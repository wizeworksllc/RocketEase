/*
 * Reconciling a TikTok publish. A post carries no client reference, so what we
 * know is the publish_id TikTok handed back — remembered per idempotency key in
 * the worker that made the call, which is the worker that reconciles it.
 *
 * A post is only PUBLIC_TO_EVERYONE-visible through publicaly_available_post_id;
 * an "Only me" post never gets one, so it keeps its publish_id and has no link.
 */
import type { ChannelDescriptor, Credential, PublishResult, PublicationStatus } from "../types";
import { now, tt } from "./client";

export type StatusBody = { data?: { status?: string; publicaly_available_post_id?: (string | number)[]; fail_reason?: string } };
type Video = { id: string; title?: string; create_time?: number; share_url?: string };
type Attempt = { startedAt: number; title: string; publishId?: string; photo: boolean };

const attempts = new Map<string, Attempt>();
const MAX_ATTEMPTS = 500;

export function rememberAttempt(key: string, a: Attempt) {
  if (attempts.size >= MAX_ATTEMPTS) attempts.delete(attempts.keys().next().value as string);
  attempts.set(key, a);
}
export const attemptFor = (key: string) => attempts.get(key);

/** publish_ids look like `p_pub_url~v2.123`, `v_pub_file~…`, or `p_inbox_url~…` for drafts; post ids are digits. */
export const isPublishId = (id: string) => /^[a-z]_(pub|inbox)_/.test(id);

export function postUrl(handle: string | undefined, id: string, photo: boolean): string | undefined {
  if (!handle || isPublishId(id)) return undefined;
  return `https://www.tiktok.com/${handle}/${photo ? "photo" : "video"}/${id}`;
}

/** The result for a finished publish: the public post id when TikTok made one, else the publish_id and no link. */
export function resultFrom(st: StatusBody, publishId: string, handle: string | undefined, photo: boolean): PublishResult {
  const publicId = st.data?.publicaly_available_post_id?.[0];
  const remoteId = publicId !== undefined ? String(publicId) : publishId;
  const draft = st.data?.status === "SEND_TO_USER_INBOX" ? { delivery: "draft" as const } : {};
  return { remoteId, url: postUrl(handle, remoteId, photo), publishedAt: now(), ...draft };
}

const fetchStatus = (token: string, publishId: string) => tt<StatusBody>("/post/publish/status/fetch/", token, { publish_id: publishId });

/*
 * Anything TikTok has not FAILED counts as created: a post still downloading will
 * appear, and re-sending it would post twice. With no publish_id (the init call
 * itself was lost) only a public video can be found, matched on its exact title.
 */
export async function findPublication(cred: Credential, channel: ChannelDescriptor, key: string): Promise<PublishResult | null> {
  const a = attempts.get(key);
  if (!a) return null;
  if (a.publishId) {
    const st = await fetchStatus(cred.accessToken, a.publishId).catch(() => null);
    if (!st || st.data?.status === "FAILED") return null;
    return resultFrom(st, a.publishId, channel.handle, a.photo);
  }
  const r = await tt<{ data?: { videos?: Video[] } }>("/video/list/?fields=id,title,create_time,share_url", cred.accessToken, { max_count: 20 }).catch(() => null);
  const hit = (r?.data?.videos ?? []).find((v) => v.title === a.title && (v.create_time ?? 0) * 1000 >= a.startedAt - 60_000);
  return hit ? { remoteId: hit.id, url: hit.share_url, publishedAt: new Date((hit.create_time ?? 0) * 1000).toISOString() } : null;
}

export async function publicationStatus(cred: Credential, channel: ChannelDescriptor, remoteId: string): Promise<PublicationStatus> {
  if (isPublishId(remoteId)) {
    const st = await fetchStatus(cred.accessToken, remoteId).catch(() => null);
    const s = st?.data?.status;
    if (s === "SEND_TO_USER_INBOX") return { state: "published" };
    if (s === "PUBLISH_COMPLETE") return { state: "published", url: resultFrom(st!, remoteId, channel.handle, remoteId.startsWith("p_")).url };
    if (s === "FAILED") return { state: "deleted" };
    return s ? { state: "processing" } : { state: "unknown" };
  }
  const r = await tt<{ data?: { videos?: { id: string; share_url?: string }[] } }>("/video/query/?fields=id,share_url", cred.accessToken, { filters: { video_ids: [remoteId] } }).catch(() => null);
  const v = r?.data?.videos?.[0];
  return v ? { state: "published", url: v.share_url } : { state: "unknown" };
}
