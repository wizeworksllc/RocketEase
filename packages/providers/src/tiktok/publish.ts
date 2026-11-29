/*
 * TikTok Content Posting API (Direct Post): video via /post/publish/video/init/,
 * photo posts via /post/publish/content/init/ (media_type PHOTO). Publishing is
 * asynchronous, so we poll /post/publish/status/fetch/ until complete.
 */
import type { ChannelDescriptor, Credential, MediaInput, PublishRequest, PublishResult } from "../types";
import { ProviderError } from "../types";
import { tt } from "./client";
import { rememberAttempt, resultFrom, type StatusBody } from "./reconcile";

type Settings = { privacy?: string; disableComment?: boolean; disableDuet?: boolean; disableStitch?: boolean };
type CreatorInfo = { data?: { privacy_level_options?: string[] } };
export type PublishOpts = { audited: boolean };

/** Photo titles stop at 90 UTF-16 units, so the caption goes in description (content-posting-api-reference-photo-post). */
const PHOTO_TITLE_MAX = 90;
const PHOTO_DESCRIPTION_MAX = 4000;
const VIDEO_TITLE_MAX = 2200;

/** Cut at a UTF-16 length without splitting a surrogate pair. */
export function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return /[\uD800-\uDBFF]$/.test(cut) ? cut.slice(0, -1) : cut;
}

/*
 * privacy_level must be one the account offers right now (creator_info), and an unaudited
 * app may only post SELF_ONLY (Content Sharing Guidelines). Never silently widened or narrowed.
 */
export async function choosePrivacy(token: string, wanted: string | undefined, opts: PublishOpts): Promise<string> {
  const pick = wanted ?? (opts.audited ? "PUBLIC_TO_EVERYONE" : "SELF_ONLY");
  if (!opts.audited && pick !== "SELF_ONLY") {
    throw new ProviderError("TikTok has not reviewed this app yet, so it can only post as Only me (SELF_ONLY).", { category: "validation", providerCode: "unaudited_client_can_only_post_to_private_accounts" });
  }
  const info = await tt<CreatorInfo>("/post/publish/creator_info/query/", token, {});
  const options = info.data?.privacy_level_options ?? [];
  if (!options.includes(pick)) {
    throw new ProviderError(`This TikTok account does not offer ${pick} right now; it offers ${options.join(", ") || "nothing"}.`, { category: "validation", providerCode: "privacy_level_option_mismatch" });
  }
  return pick;
}

/** Photos: no duet/stitch fields exist, and the caption is the description. */
export function photoBody(req: PublishRequest, privacy: string, s: Settings) {
  const text = req.text.trim();
  const postInfo = { title: clip(text.split("\n")[0] ?? "", PHOTO_TITLE_MAX), description: clip(text, PHOTO_DESCRIPTION_MAX), privacy_level: privacy, disable_comment: Boolean(s.disableComment) };
  const source = { source: "PULL_FROM_URL", photo_images: req.media.map((m) => m.ownedUrl ?? m.url), photo_cover_index: 0 };
  return { post_info: postInfo, source_info: source, post_mode: "DIRECT_POST", media_type: "PHOTO", ...(req.disclosure?.synthetic ? { is_aigc: true } : {}) };
}

export function videoBody(req: PublishRequest, privacy: string, s: Settings, video: MediaInput) {
  const cover = req.cover ? { video_cover_timestamp_ms: Math.max(0, Math.round(req.cover.offsetMs)) } : {};
  // is_aigc: Content Posting API self-declaration; TikTok then draws its own "AI-generated" tag.
  const postInfo = { title: clip(req.text, VIDEO_TITLE_MAX), privacy_level: privacy, disable_comment: Boolean(s.disableComment), disable_duet: Boolean(s.disableDuet), disable_stitch: Boolean(s.disableStitch), ...(req.disclosure?.synthetic ? { is_aigc: true } : {}), ...cover };
  return { post_info: postInfo, source_info: { source: "PULL_FROM_URL", video_url: video.ownedUrl ?? video.url } };
}

async function initPublish(token: string, req: PublishRequest, opts: PublishOpts): Promise<{ publishId: string; photo: boolean }> {
  const s = (req.settings ?? {}) as Settings;
  const privacy = await choosePrivacy(token, s.privacy, opts);
  const video = req.media.find((m) => m.mimeType.startsWith("video/"));
  const body = video ? videoBody(req, privacy, s, video) : photoBody(req, privacy, s);
  const attempt = { startedAt: Date.now(), title: body.post_info.title, photo: !video };
  rememberAttempt(req.idempotencyKey, attempt);
  const r = await tt<{ data?: { publish_id?: string } }>(video ? "/post/publish/video/init/" : "/post/publish/content/init/", token, body);
  const publishId = r.data?.publish_id;
  if (!publishId) throw new ProviderError("TikTok returned no publish id", { category: "unknown", ambiguous: true });
  rememberAttempt(req.idempotencyKey, { ...attempt, publishId });
  return { publishId, photo: !video };
}

export async function publish(cred: Credential, channel: ChannelDescriptor, req: PublishRequest, opts: PublishOpts): Promise<PublishResult> {
  const { publishId, photo } = await initPublish(cred.accessToken, req, opts);
  for (let i = 0; i < 30; i++) {
    const st = await tt<StatusBody>("/post/publish/status/fetch/", cred.accessToken, { publish_id: publishId });
    const status = st.data?.status;
    if (status === "PUBLISH_COMPLETE") return resultFrom(st, publishId, channel.handle, photo);
    if (status === "FAILED") throw new ProviderError(`TikTok rejected the post (${st.data?.fail_reason ?? "unknown"})`, { category: "validation", providerCode: st.data?.fail_reason });
    await new Promise((r) => setTimeout(r, 10_000));
  }
  throw new ProviderError("TikTok publish is still processing", { category: "temporary", ambiguous: true });
}
