/*
 * TikTok comments via the Accounts API, with the TikTok Business sign-in (Credential.linked).
 * Video ids come from /business/video/list/ item_id; business_id is that sign-in's open_id.
 * Docs: business-api.tiktok.com/portal/docs/manage-comments-on-owned-tiktok-videos/v1.3
 * Threading: root comment id. TikTok gives apps no DMs or mentions, so those kinds never appear.
 */
import type { InboxItem, InboxPage, ReplyLookup, ReplyRequest, ReplyResult } from "../inbox-types";
import type { ChannelDescriptor, Credential } from "../types";
import { ProviderError } from "../types";
import { biz, bizAuth, now } from "./client";

/* Field names from get-comments-on-an-owned-video/v1.3; create_time is epoch seconds as a string. */
export type BizComment = { comment_id: string; video_id?: string; text?: string; create_time?: string | number; unique_identifier?: string; username?: string; display_name?: string; profile_image?: string; owner?: boolean; parent_comment_id?: string; replies?: number };
type Video = { id: string; share_url?: string };
type Auth = { token: string; businessId: string };

const secs = (t: string | number | undefined) => Number(t ?? 0) || 0;
const at = (t: string | number | undefined) => (secs(t) ? new Date(secs(t) * 1000).toISOString() : now());
const LIST = { max_count: "30", sort_field: "create_time", sort_order: "desc" };

export function commentToItem(c: BizComment, ch: ChannelDescriptor, video: Video, root?: string): InboxItem {
  const parent = c.parent_comment_id ?? root;
  const mine = c.owner === true;
  return {
    remoteId: c.comment_id,
    threadRemoteId: parent ?? c.comment_id,
    kind: "comment",
    direction: mine ? "outbound" : "inbound",
    author: mine ? { remoteId: ch.remoteId, name: ch.name } : { remoteId: c.unique_identifier ?? c.username ?? c.comment_id, name: c.display_name ?? c.username ?? "TikTok user", handle: c.username ? `@${c.username}` : undefined, avatarUrl: c.profile_image },
    text: c.text ?? "",
    occurredAt: at(c.create_time),
    inReplyToRemoteId: parent,
    postRemoteId: video.id,
    postUrl: video.share_url,
  };
}

/** The newest 10 public posts (max_count default 10, max 20: get-post-data-of-a-tiktok-account/v1.3). */
async function recentVideos(a: Auth): Promise<Video[]> {
  const r = await biz<{ videos?: { item_id?: string; share_url?: string }[] }>("/business/video/list/", a.token, { query: { business_id: a.businessId, fields: JSON.stringify(["item_id", "share_url"]), max_count: "10" } });
  return (r.videos ?? []).flatMap((v) => (v.item_id ? [{ id: v.item_id, share_url: v.share_url }] : []));
}

// Limit the cursor to the current page of threads. Recheck periodically because
// a deletion and a new reply can leave the count unchanged.
const RECHECK_MS = 15 * 60_000;
type Threads = Record<string, { count: number; checkedAt: number; latest?: string }>;
function previousThreads(cursor?: string): Threads {
  if (!cursor) return {};
  try {
    const threads = JSON.parse(cursor);
    return threads && typeof threads === "object" && !Array.isArray(threads) ? threads : {};
  } catch {
    return {};
  }
}

async function commentsFor(a: Auth, video: Video, ch: ChannelDescriptor, previous: Threads, next: Threads, since?: string): Promise<InboxItem[]> {
  const page = await biz<{ comments?: BizComment[] }>("/business/comment/list/", a.token, { query: { business_id: a.businessId, video_id: video.id, ...LIST } });
  const out: InboxItem[] = [];
  for (const c of page.comments ?? []) {
    const item = commentToItem(c, ch, video);
    if (!since || item.occurredAt > since) out.push(item);
    if (!c.replies) continue;
    const key = `${video.id}:${c.comment_id}`;
    const prior = since ? previous[key] : undefined;
    if (prior?.count === c.replies && Date.now() - prior.checkedAt < RECHECK_MS) {
      next[key] = prior;
      continue;
    }
    // Propagate failures: the worker only commits the new cursor on success.
    const replies = await biz<{ comments?: BizComment[] }>("/business/comment/reply/list/", a.token, {
      query: { business_id: a.businessId, video_id: video.id, comment_id: c.comment_id, max_count: "30" },
    });
    // Other threads may have advanced the channel timestamp during a skipped poll.
    const cutoff = prior?.latest ?? since;
    let latest = cutoff;
    for (const r of replies.comments ?? []) {
      const ri = commentToItem(r, ch, video, c.comment_id);
      if (!cutoff || ri.occurredAt > cutoff) out.push(ri);
      if (!latest || ri.occurredAt > latest) latest = ri.occurredAt;
    }
    next[key] = { count: c.replies, checkedAt: Date.now(), latest };
  }
  return out;
}

export async function fetchInbox(cred: Credential, ch: ChannelDescriptor, opts: { since?: string; cursor?: string }): Promise<InboxPage> {
  if (!ch.capabilities.inbox.comments) return { items: [] };
  const a = bizAuth(cred);
  const out: InboxItem[] = [];
  const previous = previousThreads(opts.cursor);
  const next: Threads = {};
  for (const v of await recentVideos(a)) out.push(...(await commentsFor(a, v, ch, previous, next, opts.since)));
  return { items: out.sort((a, b) => a.occurredAt.localeCompare(b.occurredAt)), cursor: JSON.stringify(next) };
}

/** The reply endpoint is video-scoped; when the caller has no post id, locate the root comment on recent videos. */
async function videoOfComment(a: Auth, commentId: string): Promise<string | undefined> {
  for (const v of await recentVideos(a)) {
    const page = await biz<{ comments?: BizComment[] }>("/business/comment/list/", a.token, { query: { business_id: a.businessId, video_id: v.id, ...LIST } }).catch(() => ({ comments: [] as BizComment[] }));
    if ((page.comments ?? []).some((c) => c.comment_id === commentId)) return v.id;
  }
  return undefined;
}

/** Reply to a comment. TikTok replies attach to the root comment of the thread. */
export async function reply(cred: Credential, ch: ChannelDescriptor, req: ReplyRequest): Promise<ReplyResult> {
  if (req.kind !== "comment") throw new ProviderError("TikTok only supports replying to comments.", { category: "permission" });
  if (!ch.capabilities.inbox.reply) throw new ProviderError("This TikTok account did not grant comment management.", { category: "permission", providerCode: "scope_not_authorized" });
  const a = bizAuth(cred);
  const videoId = req.postRemoteId ?? (await videoOfComment(a, req.threadRemoteId));
  if (!videoId) throw new ProviderError("Could not find the TikTok video this comment belongs to.", { category: "deleted" });
  const r = await biz<{ comment_id?: string }>("/business/comment/reply/create/", a.token, { body: { business_id: a.businessId, video_id: videoId, comment_id: req.inReplyToRemoteId ?? req.threadRemoteId, text: req.text } });
  if (!r.comment_id) throw new ProviderError("TikTok returned no comment id", { category: "unknown", ambiguous: true });
  return { remoteId: r.comment_id, sentAt: now() };
}

/**
 * TikTok exposes no client reference on comments. Reconcile structurally: our
 * own reply under the same root comment, same text, created at or after the
 * attempt — nothing is written into the visible text.
 */
export async function findReply(cred: Credential, ch: ChannelDescriptor, lookup: ReplyLookup): Promise<ReplyResult | null> {
  const root = lookup.inReplyToRemoteId ?? lookup.threadRemoteId;
  const a = bizAuth(cred);
  const videoId = lookup.postRemoteId ?? (await videoOfComment(a, root).catch(() => undefined));
  if (!videoId) return null;
  const after = Math.floor(Date.parse(lookup.sentAfter) / 1000);
  const page = await biz<{ comments?: BizComment[] }>("/business/comment/reply/list/", a.token, {
    query: { business_id: a.businessId, video_id: videoId, comment_id: root, max_count: "30" },
  }).catch(() => ({ comments: [] as BizComment[] }));
  const hit = (page.comments ?? []).find((c) => c.owner === true && (c.text ?? "") === lookup.text && secs(c.create_time) >= after);
  return hit ? { remoteId: hit.comment_id, sentAt: at(hit.create_time) } : null;
}
