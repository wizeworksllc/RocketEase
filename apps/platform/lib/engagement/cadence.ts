const QUIET_AFTER_MS = 30 * 60_000;
const QUIET_EVERY_MS = 13 * 60_000;
/** Replies come right after a post goes out, so a fresh post keeps the 2-min poll. */
export const JUST_PUBLISHED_MS = 60 * 60_000;

type Cursor = { freshAt: Date | null; lastSuccessAt: Date | null };

/** A channel with no inbox activity and no post for a while is polled about every 15 min; either restores the 2-min poll. */
export function inboxPollDue(cursor: Cursor | undefined, now = Date.now(), lastPublishedAt?: Date | null): boolean {
  if (!cursor?.freshAt || !cursor.lastSuccessAt) return true;
  if (now - cursor.freshAt.getTime() < QUIET_AFTER_MS) return true;
  if (lastPublishedAt && now - lastPublishedAt.getTime() < JUST_PUBLISHED_MS) return true;
  return now - cursor.lastSuccessAt.getTime() >= QUIET_EVERY_MS;
}
