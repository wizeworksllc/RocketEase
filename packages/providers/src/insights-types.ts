// Insights contract. Adapters return raw facts with provider-native metric keys mapped onto the canonical
// names in the platform's metric registry; the platform owns aggregation, comparison and freshness.
export type CanonicalMetric =
  | "impressions"
  | "reach"
  // Meta's successor to reach (June 2026): unique accounts that VIEWED the media, not those it was
  // delivered to. Kept separate on purpose: never summed or charted with reach as one series.
  | "viewers"
  | "video_views"
  | "reactions"
  | "comments"
  | "shares"
  | "saves"
  | "engagement"
  | "link_clicks"
  | "followers"
  | "follower_gain"
  | "watch_time_minutes"
  /** Paid-only (scope = paid); imported from ad accounts. */
  | "spend"
  | "conversions";

export type InsightFact = {
  /** "channel" for account-level series, "post" for a remote publication. */
  entity: "channel" | "post";
  /** Remote post id when entity = post; omitted for channel facts. */
  remoteId?: string;
  metric: CanonicalMetric;
  /** Calendar day in the provider's reporting timezone (YYYY-MM-DD). */
  day: string;
  value: number;
  /** Provider metric name this value came from (provenance). */
  source: string;
};

export type InsightsRequest = {
  /** Inclusive day range, YYYY-MM-DD. */
  since: string;
  until: string;
  /** Remote post ids to fetch post-level facts for (published in the window or shortly before). */
  postRemoteIds?: string[];
  /** Day the oldest of `postRemoteIds` was published, so a per-post total can cover the post's whole life. */
  postsPublishedFrom?: string;
};

export type InsightsPage = {
  facts: InsightFact[];
  /** Provider-side timezone the days are bucketed in. */
  timezone?: string;
  /** Metric names the API rejected as no longer valid. The rest of the page is good; this lets the
   *  platform say which numbers are missing and why, instead of showing an empty chart. */
  unsupportedMetrics?: string[];
};
