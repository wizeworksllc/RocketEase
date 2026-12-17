/*
 * Which networks can bring in posts made in their own app. A yes means the
 * adapter has `listRecentPosts`; every no carries the reason, in plain words.
 */
import type { Network } from "../types";

export type OutsideSupport = { state: "yes" | "no" | "not_now" | "next"; reason?: string; doc?: string };

export const OUTSIDE_POSTS: Partial<Record<Network, OutsideSupport>> = {
  tiktok: { state: "yes", doc: "https://developers.tiktok.com/doc/tiktok-api-v2-video-list" },
  instagram: { state: "next", reason: "Built next." },
  facebook: { state: "next", reason: "Built next." },
  threads: { state: "next", reason: "Built next." },
  linkedin: { state: "next", reason: "Pages are built next. LinkedIn lets only approved partners read a member's own posts (r_member_social)." },
  youtube: { state: "next", reason: "Built next." },
  pinterest: { state: "next", reason: "Built next." },
  bluesky: { state: "next", reason: "Built next." },
  google_business: { state: "next", reason: "Built next." },
  x: { state: "not_now", reason: "X charges for every read, so this stays off for now." },
  /** The local demo network, so the whole loop runs without a real account. */
  mock: { state: "yes" },
};

export const outsideSupport = (network: string): OutsideSupport => OUTSIDE_POSTS[network as Network] ?? { state: "no", reason: "This network has no way for apps to read its posts." };
