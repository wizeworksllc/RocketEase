/*
 * Demo "phone posts": two posts per channel that RocketEase did not make, plus
 * everything the mock published, so the import's skip-our-own path is exercised.
 */
import type { RecentPost, RecentPostsRequest } from "../outside/types";

type Published = { remoteId: string; url?: string; publishedAt: string; channelId: string; text: string };

const PHONE = [
  { n: 1, hoursAgo: 30, text: "Behind the scenes at the shop today. Filmed on my phone." },
  { n: 2, hoursAgo: 200, text: "Quick tip: three ways to use our new spray." },
];

export function listRecentPosts(channelRemoteId: string, published: Published[], req: RecentPostsRequest): RecentPost[] {
  const since = Date.parse(req.since);
  const phone: RecentPost[] = PHONE.map((p) => {
    const remoteId = `phone_${channelRemoteId}_${p.n}`;
    const views = 900 + p.n * 410;
    return {
      remoteId, url: `https://example.com/mock/${remoteId}`, publishedAt: new Date(Date.now() - p.hoursAgo * 3_600_000).toISOString(), text: p.text, format: "video",
      facts: [{ entity: "post", remoteId, metric: "video_views", day: req.day, value: views, source: "mock.video.views" }, { entity: "post", remoteId, metric: "reactions", day: req.day, value: Math.round(views / 9), source: "mock.video.likes" }],
    };
  });
  const ours: RecentPost[] = published.filter((p) => p.channelId === channelRemoteId).map((p) => ({ remoteId: p.remoteId, url: p.url, publishedAt: p.publishedAt, text: p.text, format: "video", facts: [] }));
  return [...phone, ...ours].filter((p) => Date.parse(p.publishedAt) >= since).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
