/*
 * Request bodies for the Content Posting API. Direct post: every interaction is OFF
 * unless the person switched it on. Draft (MEDIA_UPLOAD / inbox): only title and
 * description travel — the rest is "Only works for post_mode = DIRECT POST".
 */
import type { MediaInput, PublishRequest } from "../types";
import type { TikTokPostSettings } from "./post-fields";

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

/** brand_organic_toggle = "Your brand", brand_content_toggle = "Branded content". */
function commercialFields(s: TikTokPostSettings) {
  return { brand_organic_toggle: Boolean(s.commercial && s.yourBrand), brand_content_toggle: Boolean(s.commercial && s.brandedContent) };
}

const aigc = (req: PublishRequest) => (req.disclosure?.synthetic ? { is_aigc: true } : {});

function photoText(req: PublishRequest) {
  const text = req.text.trim();
  return { title: clip(text.split("\n")[0] ?? "", PHOTO_TITLE_MAX), description: clip(text, PHOTO_DESCRIPTION_MAX) };
}

function photoSource(req: PublishRequest) {
  return { source: "PULL_FROM_URL", photo_images: req.media.map((m) => m.ownedUrl ?? m.url), photo_cover_index: 0 };
}

/** Photos: no duet/stitch fields exist, and the caption is the description. */
export function photoBody(req: PublishRequest, privacy: string, s: TikTokPostSettings) {
  // auto_add_music: TikTok picks a song; DIRECT_POST only, so the draft body never sends it.
  const music = req.networkMusic?.kind === "auto" ? { auto_add_music: true } : {};
  const postInfo = { ...photoText(req), privacy_level: privacy, disable_comment: !s.allowComment, ...commercialFields(s), ...aigc(req), ...music };
  return { post_info: postInfo, source_info: photoSource(req), post_mode: "DIRECT_POST", media_type: "PHOTO" };
}

export function videoBody(req: PublishRequest, privacy: string, s: TikTokPostSettings, video: MediaInput) {
  const cover = req.cover ? { video_cover_timestamp_ms: Math.max(0, Math.round(req.cover.offsetMs)) } : {};
  // is_aigc: Content Posting API self-declaration; TikTok then draws its own "AI-generated" tag.
  const postInfo = { title: clip(req.text, VIDEO_TITLE_MAX), privacy_level: privacy, disable_comment: !s.allowComment, disable_duet: !s.allowDuet, disable_stitch: !s.allowStitch, ...commercialFields(s), ...aigc(req), ...cover };
  return { post_info: postInfo, source_info: { source: "PULL_FROM_URL", video_url: video.ownedUrl ?? video.url } };
}

/** Sent to the creator's TikTok inbox; they pick privacy and the rest in TikTok. */
export function photoDraftBody(req: PublishRequest) {
  return { post_info: photoText(req), source_info: photoSource(req), post_mode: "MEDIA_UPLOAD", media_type: "PHOTO" };
}

/** /post/publish/inbox/video/init/ takes only the source; the caption is typed in TikTok. */
export function videoDraftBody(video: MediaInput) {
  return { source_info: { source: "PULL_FROM_URL", video_url: video.ownedUrl ?? video.url } };
}
