/*
 * Posts made outside RocketEase: what a network says the account posted, read
 * back so a phone post shows in Posts, the Grid and Analytics. Read-only: an
 * adapter lists, it never edits or deletes.
 */
import type { InsightFact } from "../insights-types";
import type { PublishFormat } from "../types";

export type RecentPost = {
  remoteId: string;
  url?: string;
  /** ISO instant the network says the post went live. */
  publishedAt: string;
  text: string;
  title?: string;
  format: PublishFormat;
  /** A short-lived picture of the post; the platform copies it, because the link expires. */
  coverUrl?: string;
  durationSeconds?: number;
  width?: number;
  height?: number;
  /** Lifetime totals as read now, recorded on `RecentPostsRequest.day`. */
  facts: InsightFact[];
};

export type RecentPostsRequest = {
  /** ISO instant: list back to here, newest first. */
  since: string;
  /** The day the totals are recorded on (YYYY-MM-DD). */
  day: string;
};
