const QUIET_AFTER_MS = 30 * 60_000;
const QUIET_EVERY_MS = 13 * 60_000;
/**
 * A channel that takes direct messages but has had no webhook in a day is
 * polling-only (an unpublished Meta app gets none), so a quiet one is read
 * about every 4 minutes instead of 14: a DM should not wait a quarter hour.
 */
export const POLL_ONLY_EVERY_MS = 3 * 60_000;
/** Without a webhook for this long, a channel counts as polling-only. */
export const WEBHOOK_SILENCE_MS = 24 * 3_600_000;
/** Replies come right after a post goes out, so a fresh post keeps the 2-min poll. */
export const JUST_PUBLISHED_MS = 60 * 60_000;

type Cursor = { freshAt: Date | null; lastSuccessAt: Date | null };

/** A channel with no inbox activity and no post for a while is polled less often; either restores the 2-min poll. */
export function inboxPollDue(cursor: Cursor | undefined, now = Date.now(), lastPublishedAt?: Date | null, quietEveryMs = QUIET_EVERY_MS): boolean {
  if (!cursor?.freshAt || !cursor.lastSuccessAt) return true;
  if (now - cursor.freshAt.getTime() < QUIET_AFTER_MS) return true;
  if (lastPublishedAt && now - lastPublishedAt.getTime() < JUST_PUBLISHED_MS) return true;
  return now - cursor.lastSuccessAt.getTime() >= quietEveryMs;
}
