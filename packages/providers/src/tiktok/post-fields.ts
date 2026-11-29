/*
 * A TikTok post's own settings, and the rules TikTok's Direct Post guidelines set for
 * the screen that collects them (developers.tiktok.com/doc/content-sharing-guidelines,
 * updated 2026-08-04). Client-safe: Create and the publisher read the same rules.
 */
import type { ValidationIssue } from "../types";

/** Nothing has a default: TikTok requires the person to pick privacy and switch each interaction on. */
export type TikTokPostSettings = {
  delivery?: "direct" | "draft";
  privacy?: string;
  allowComment?: boolean;
  allowDuet?: boolean;
  allowStitch?: boolean;
  commercial?: boolean;
  yourBrand?: boolean;
  brandedContent?: boolean;
};

/** creator_info, read fresh each time the post screen opens. */
export type TikTokCreatorInfo = {
  nickname: string;
  username?: string;
  avatarUrl?: string;
  privacyOptions: string[];
  commentDisabled: boolean;
  duetDisabled: boolean;
  stitchDisabled: boolean;
  maxVideoSeconds: number | null;
};

export const PRIVACY_LABEL: Record<string, string> = {
  PUBLIC_TO_EVERYONE: "Everyone",
  MUTUAL_FOLLOW_FRIENDS: "Friends",
  FOLLOWER_OF_CREATOR: "Followers",
  SELF_ONLY: "Only me",
};

/** TikTok's own words, quoted from the guidelines. */
export const TIKTOK_TEXT = {
  needCommercialChoice: "You need to indicate if your content promotes yourself, a third party, or both.",
  brandedNotPrivate: "Branded content visibility cannot be set to private.",
  processing: "After you publish, it can take a few minutes for the post to process and appear on your profile.",
  draft: "TikTok sends the post to your TikTok inbox. Open the notification in the TikTok app to edit and post it.",
};

export const TIKTOK_LINKS = {
  music: "https://www.tiktok.com/legal/page/global/music-usage-confirmation/en",
  brandedContent: "https://www.tiktok.com/legal/page/global/bc-policy/en",
};

export const isDraft = (s: TikTokPostSettings) => s.delivery === "draft";

/** The label TikTok will put on the post, or null when it is not commercial. */
export function commercialLabel(s: TikTokPostSettings): string | null {
  if (!s.commercial) return null;
  if (s.brandedContent) return "Your photo/video will be labeled as 'Paid partnership'";
  if (s.yourBrand) return "Your photo/video will be labeled as 'Promotional content'";
  return null;
}

/** Which policies the declaration above Publish must link. */
export const declarationNeedsBrandedPolicy = (s: TikTokPostSettings) => Boolean(s.commercial && s.brandedContent);

/** The guideline rules a post must meet before anything goes to TikTok. Draft delivery skips the direct-post ones. */
export function tiktokSettingsIssues(s: TikTokPostSettings): ValidationIssue[] {
  if (isDraft(s)) return [];
  const issues: ValidationIssue[] = [];
  if (!s.privacy) issues.push({ severity: "error", code: "privacy_level_required", message: "Choose who can see this TikTok post.", field: "settings" });
  if (s.commercial && !s.yourBrand && !s.brandedContent) issues.push({ severity: "error", code: "commercial_choice_required", message: TIKTOK_TEXT.needCommercialChoice, field: "settings" });
  if (s.commercial && s.brandedContent && s.privacy === "SELF_ONLY") issues.push({ severity: "error", code: "branded_content_private", message: TIKTOK_TEXT.brandedNotPrivate, field: "settings" });
  return issues;
}
