/** Shortest wait after a rate limit, whatever the network says. */
export const BACKOFF_FLOOR_SECONDS = 300;
/** Longest wait: a channel is never parked for more than six hours. */
export const BACKOFF_CEILING_SECONDS = 6 * 60 * 60;

/**
 * When to ask a rate-limited channel again. `failures` counts this failure too,
 * so the waits go 5, 10, 20, 40 minutes … up to the ceiling. A longer
 * Retry-After from the network always wins.
 */
export function rateLimitRetryAt(failures: number, retryAfterSeconds: number | undefined, now: Date): Date {
  const doubled = BACKOFF_FLOOR_SECONDS * 2 ** Math.max(0, Math.min(failures - 1, 16));
  const wait = Math.min(BACKOFF_CEILING_SECONDS, Math.max(doubled, retryAfterSeconds ?? 0));
  return new Date(now.getTime() + wait * 1000);
}

/** True while the channel waits out a rate limit. */
export const isBackingOff = (retryAt: Date | null | undefined, now: Date) => !!retryAt && retryAt.getTime() > now.getTime();
