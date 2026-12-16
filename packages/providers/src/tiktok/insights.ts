/*
 * TikTok insights → canonical facts.
 *   Display API (always): lifetime follower count and per-video totals,
 *   recorded on the day fetched (revisions track growth).
 *   Accounts API (TikTok Business sign-in, user.insights): one row per day in `metrics`.
 *   Docs: business-api.tiktok.com/portal/docs/get-profile-data-of-a-tiktok-account/v1.3
 */
import type { CanonicalMetric, InsightFact, InsightsPage, InsightsRequest } from "../insights-types";
import type { ChannelDescriptor, Credential } from "../types";
import { biz, bizAuth, tt } from "./client";
import { isPublishId } from "./reconcile";

type UserStats = { follower_count?: number; likes_count?: number };
type VideoStats = { id: string; view_count?: number; like_count?: number; comment_count?: number; share_count?: number };
type DailyRow = { date?: string } & Record<string, unknown>;

const VIDEO_MAP: [keyof VideoStats, CanonicalMetric][] = [["view_count", "video_views"], ["like_count", "reactions"], ["comment_count", "comments"], ["share_count", "shares"]];
/* Each needs user.insights. profile_views has no canonical metric (it is not impressions), so it is not read.
   unique_video_views is "daily reached audience"; daily_total_followers is "daily net growth". */
const DAILY_MAP: [string, CanonicalMetric][] = [["video_views", "video_views"], ["unique_video_views", "reach"], ["likes", "reactions"], ["comments", "comments"], ["shares", "shares"], ["daily_total_followers", "follower_gain"]];
/** "The maximum supported look-back period is 60 days." */
const LOOKBACK_DAYS = 60;

async function snapshotFacts(token: string, day: string): Promise<InsightFact[]> {
  const me = await tt<{ data?: { user?: UserStats } }>("/user/info/?fields=follower_count,likes_count", token).catch(() => ({ data: {} as { user?: UserStats } }));
  const u = me.data?.user;
  return typeof u?.follower_count === "number" ? [{ entity: "channel", metric: "followers", day, value: u.follower_count, source: "tiktok.user.follower_count" }] : [];
}

async function videoFacts(token: string, ids: string[], day: string): Promise<InsightFact[]> {
  const out: InsightFact[] = [];
  for (let i = 0; i < ids.length; i += 20) {
    const r = await tt<{ data?: { videos?: VideoStats[] } }>("/video/query/?fields=id,view_count,like_count,comment_count,share_count", token, { filters: { video_ids: ids.slice(i, i + 20) } }).catch(() => ({ data: { videos: [] as VideoStats[] } }));
    for (const v of r.data?.videos ?? []) for (const [key, metric] of VIDEO_MAP) if (typeof v[key] === "number") out.push({ entity: "post", remoteId: v.id, metric, day, value: v[key] as number, source: `tiktok.video.${key}` });
  }
  return out;
}

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

/** Daily account metrics from /business/get/ (`metrics`: one object per date). */
async function dailyFacts(cred: Credential, req: InsightsRequest): Promise<InsightFact[]> {
  const a = bizAuth(cred);
  const since = req.since < daysAgo(LOOKBACK_DAYS) ? daysAgo(LOOKBACK_DAYS) : req.since;
  const fields = JSON.stringify(DAILY_MAP.map(([key]) => key));
  const acct = await biz<{ metrics?: DailyRow[] }>("/business/get/", a.token, { query: { business_id: a.businessId, fields, start_date: since, end_date: req.until } });
  return (acct.metrics ?? []).flatMap((row) =>
    DAILY_MAP.flatMap(([key, metric]) => (row.date && typeof row[key] === "number" ? [{ entity: "channel" as const, metric, day: row.date, value: row[key] as number, source: `tiktok.business.${key}` }] : [])),
  );
}

export async function fetchInsights(cred: Credential, ch: ChannelDescriptor, req: InsightsRequest): Promise<InsightsPage> {
  const t = cred.accessToken;
  const facts = await snapshotFacts(t, req.until);
  if (ch.capabilities.insights.audience) facts.push(...(await dailyFacts(cred, req)));
  /* An "Only me" post keeps its publish_id; one in a batch makes TikTok refuse all 20. */
  const videoIds = (req.postRemoteIds ?? []).filter((id) => !isPublishId(id));
  facts.push(...(await videoFacts(t, videoIds, req.until)));
  return { facts, timezone: "UTC" };
}
