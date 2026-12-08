import type { Network } from "./types";

// How a network's post facts add up. "snapshot": the post's running total, stored on the day fetched,
// so only the newest one counts. "daily": that day's own value, so the days are summed.
export type PostFactShape = "snapshot" | "daily";

export const POST_FACT_SHAPE: Record<Network, PostFactShape> = {
  facebook: "snapshot", // lifetime post insights (meta/insights.ts postFacts)
  instagram: "snapshot",
  threads: "snapshot",
  linkedin: "snapshot", // lifetime per-share totals
  tiktok: "snapshot", // video counters
  x: "snapshot", // public_metrics counters
  bluesky: "snapshot", // like/reply/repost counts
  youtube: "snapshot", // per-video totals for the pull window, recorded on its last day
  google_business: "snapshot", // no post facts today
  pinterest: "daily", // pin analytics daily_metrics
  mock: "daily", // one value per day in the window
};

/** Networks whose post facts are summed across days. */
export const DAILY_POST_FACT_NETWORKS = (Object.keys(POST_FACT_SHAPE) as Network[]).filter((n) => POST_FACT_SHAPE[n] === "daily");
