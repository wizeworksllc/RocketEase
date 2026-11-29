/*
 * Which networks let an app leave a post as a DRAFT the owner finishes in the
 * network's own app. A yes cites its document; a no says why. Checked 2026-11-28.
 */
export type DraftSupport =
  | { draft: true; doc: string; where: string }
  | { draft: false; reason: string };

export const DRAFT_SUPPORT: Record<string, DraftSupport> = {
  tiktok: {
    draft: true,
    doc: "developers.tiktok.com/doc/content-posting-api-reference-upload-video (video, inbox/video/init) and …-photo-post (post_mode MEDIA_UPLOAD); status SEND_TO_USER_INBOX",
    where: "a notification in the TikTok app inbox",
  },
  facebook: { draft: false, reason: "The Pages API documents unpublished posts only as scheduled posts, not as drafts the Page can finish." },
  instagram: { draft: false, reason: "An Instagram media container that is not published expires after 24 hours; there is no draft." },
  linkedin: { draft: false, reason: "The Posts API accepts only PUBLISHED when a post is created; DRAFT is a read-only state." },
  youtube: { draft: false, reason: "videos.insert has no draft state; a private upload is still a published video." },
  x: { draft: false, reason: "The X API has no draft field on post creation." },
  threads: { draft: false, reason: "The Threads API has no draft or unpublished option; a container is published or nothing." },
  google_business: { draft: false, reason: "A Business Profile post's state is set by Google (live, processing, rejected); there is no draft." },
  pinterest: { draft: false, reason: "Not documented in the Pinterest v5 create-pin reference we could read." },
  bluesky: { draft: false, reason: "Not documented in the AT Protocol post guide we could read." },
};

export const canDraft = (network: string) => DRAFT_SUPPORT[network]?.draft === true;

/** Asking for draft delivery where the network has none is an error, never a silent direct post. */
export function draftIssue(network: string, settings: Record<string, unknown> | null | undefined) {
  if (settings?.delivery !== "draft" || canDraft(network)) return null;
  const s = DRAFT_SUPPORT[network];
  return { severity: "error" as const, code: "draft_unsupported", message: `This network cannot take a draft. ${s && !s.draft ? s.reason : ""}`.trim(), field: "settings" as const };
}
