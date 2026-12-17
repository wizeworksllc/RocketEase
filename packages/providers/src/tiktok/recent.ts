/*
 * Videos the account posted, newest first, from the Display API (video.list).
 * Docs: developers.tiktok.com/doc/tiktok-api-v2-video-list — POST, up to 20 a
 * page, sorted by create_time descending; `cursor` is milliseconds, create_time
 * is seconds. The list holds the account's PUBLIC videos only.
 */
import type { CanonicalMetric, InsightFact } from "../insights-types";
import type { RecentPost, RecentPostsRequest } from "../outside/types";
import type { Credential } from "../types";
import { tt } from "./client";

type Video = {
  id: string; create_time?: number; cover_image_url?: string; share_url?: string; video_description?: string; title?: string;
  duration?: number; width?: number; height?: number; view_count?: number; like_count?: number; comment_count?: number; share_count?: number;
};
type Page = { data?: { videos?: Video[]; cursor?: number; has_more?: boolean } };

const FIELDS = "id,create_time,cover_image_url,share_url,video_description,title,duration,width,height,view_count,like_count,comment_count,share_count";
const PAGE_SIZE = 20;
/** At most 200 videos a check; a busier account is read back over later checks. */
const MAX_PAGES = 10;
const TOTALS: [keyof Video, CanonicalMetric][] = [["view_count", "video_views"], ["like_count", "reactions"], ["comment_count", "comments"], ["share_count", "shares"]];

function totals(v: Video, day: string): InsightFact[] {
  return TOTALS.flatMap(([key, metric]) => (typeof v[key] === "number" ? [{ entity: "post" as const, remoteId: v.id, metric, day, value: v[key] as number, source: `tiktok.video.${key}` }] : []));
}

export function toRecentPost(v: Video, day: string): RecentPost {
  return {
    remoteId: v.id, url: v.share_url, publishedAt: new Date((v.create_time ?? 0) * 1000).toISOString(),
    text: v.video_description ?? "", title: v.title || undefined, format: "video", coverUrl: v.cover_image_url,
    durationSeconds: v.duration, width: v.width, height: v.height, facts: totals(v, day),
  };
}

export async function listRecentPosts(cred: Credential, req: RecentPostsRequest): Promise<RecentPost[]> {
  const since = Date.parse(req.since);
  const out: RecentPost[] = [];
  let cursor: number | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const r = await tt<Page>(`/video/list/?fields=${FIELDS}`, cred.accessToken, { max_count: PAGE_SIZE, ...(cursor ? { cursor } : {}) });
    const videos = r.data?.videos ?? [];
    for (const v of videos) if ((v.create_time ?? 0) * 1000 >= since) out.push(toRecentPost(v, req.day));
    const oldest = videos.at(-1)?.create_time ?? 0;
    if (!r.data?.has_more || !r.data.cursor || oldest * 1000 < since) break;
    cursor = r.data.cursor;
  }
  return out;
}
