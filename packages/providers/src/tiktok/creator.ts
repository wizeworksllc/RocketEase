/*
 * creator_info: what this TikTok account may do right now. Read when the post screen
 * opens and again right before a direct post, because it changes (spam limits,
 * privacy options, a creator switching duet off).
 */
import type { Credential, MediaInput } from "../types";
import { ProviderError } from "../types";
import { tt } from "./client";
import type { TikTokCreatorInfo, TikTokPostSettings } from "./post-fields";

type Raw = { data?: { creator_avatar_url?: string; creator_username?: string; creator_nickname?: string; privacy_level_options?: string[]; comment_disabled?: boolean; duet_disabled?: boolean; stitch_disabled?: boolean; max_video_post_duration_sec?: number } };

/** A creator who cannot post right now gets TikTok's own error (e.g. spam_risk_too_many_posts), thrown as is. */
export async function fetchCreatorInfo(cred: Credential): Promise<TikTokCreatorInfo> {
  const d = (await tt<Raw>("/post/publish/creator_info/query/", cred.accessToken, {})).data ?? {};
  return {
    nickname: d.creator_nickname ?? d.creator_username ?? "TikTok account",
    username: d.creator_username,
    avatarUrl: d.creator_avatar_url,
    privacyOptions: d.privacy_level_options ?? [],
    commentDisabled: Boolean(d.comment_disabled),
    duetDisabled: Boolean(d.duet_disabled),
    stitchDisabled: Boolean(d.stitch_disabled),
    maxVideoSeconds: typeof d.max_video_post_duration_sec === "number" ? d.max_video_post_duration_sec : null,
  };
}

const refuse = (message: string, providerCode: string) => new ProviderError(message, { category: "validation", providerCode });

/*
 * The privacy the person chose, checked against the account and the app's audit state.
 * Never a default: an unchosen privacy is refused, not filled in.
 */
export function checkAgainstCreator(info: TikTokCreatorInfo, s: TikTokPostSettings, video: MediaInput | undefined, audited: boolean): string {
  const pick = s.privacy;
  if (!pick) throw refuse("Choose who can see this TikTok post.", "privacy_level_required");
  if (!audited && pick !== "SELF_ONLY") throw refuse("TikTok has not reviewed this app yet, so it can only post as Only me (SELF_ONLY).", "unaudited_client_can_only_post_to_private_accounts");
  if (!info.privacyOptions.includes(pick)) throw refuse(`This TikTok account does not offer ${pick} right now; it offers ${info.privacyOptions.join(", ") || "nothing"}.`, "privacy_level_option_mismatch");
  const secs = video?.durationSeconds;
  if (video && info.maxVideoSeconds && secs && secs > info.maxVideoSeconds) throw refuse(`This video is ${Math.round(secs)} seconds; this TikTok account can post up to ${info.maxVideoSeconds}.`, "video_too_long_for_creator");
  return pick;
}
