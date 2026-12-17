/*
 * The per-account choice for posts made outside RocketEase. Pure: the worker,
 * the setting action and the Connected accounts screen share it. On by default
 * (ease: nothing to set up); the first check looks back 90 days.
 */
export const HORIZONS = ["90d", "30d", "today"] as const;
export type Horizon = (typeof HORIZONS)[number];
export const HORIZON_LABEL: Record<Horizon, string> = { "90d": "Last 90 days", "30d": "Last 30 days", today: "From today on" };

export type OutsideSettings = { enabled: boolean; horizon: Horizon; /** When the switch was last turned on; "today" counts from here. */ since: string | null };

const DAY = 86_400_000;
/** Later checks re-read this far back, so totals and pictures of recent posts stay fresh. */
export const REFRESH_DAYS = 30;

export const isHorizon = (v: unknown): v is Horizon => HORIZONS.includes(v as Horizon);

export function readOutsideSettings(settings: Record<string, unknown> | null | undefined): OutsideSettings {
  const raw = (settings?.outsidePosts ?? {}) as Partial<OutsideSettings>;
  return { enabled: raw.enabled !== false, horizon: isHorizon(raw.horizon) ? raw.horizon : "90d", since: typeof raw.since === "string" ? raw.since : null };
}

/** The oldest post the account wants brought in. */
export function horizonStart(s: OutsideSettings, channelCreatedAt: Date): Date {
  const from = s.since ? new Date(s.since) : channelCreatedAt;
  if (s.horizon === "today") return from;
  return new Date(from.getTime() - (s.horizon === "30d" ? 30 : 90) * DAY);
}

/** How far back this check lists: the whole horizon the first time, then the last 30 days inside it. */
export function listSince(s: OutsideSettings, channelCreatedAt: Date, lastSuccessAt: Date | null, now: Date): Date {
  const start = horizonStart(s, channelCreatedAt);
  if (!lastSuccessAt) return start;
  const refresh = new Date(now.getTime() - REFRESH_DAYS * DAY);
  return refresh > start ? refresh : start;
}
