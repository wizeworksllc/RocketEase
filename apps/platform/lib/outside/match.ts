/*
 * Sorting what a network listed: posts RocketEase already knows, posts it made
 * but knows by another id, and posts made somewhere else. Pure.
 *
 * "Another id": a TikTok "Only me" post keeps the publish_id TikTok handed back,
 * not the video id. When the same caption shows up within minutes of a post we
 * made, it is that post, and it is CLAIMED (given its real id), never imported.
 */
import type { RecentPost } from "@rocketease/providers";

export type OurPost = { variantId: string; remoteId: string; publishedAt: Date; text: string };
export type Sorted = { known: RecentPost[]; claims: { variantId: string; oldRemoteId: string; post: RecentPost }[]; fresh: RecentPost[] };

const WINDOW_MS = 15 * 60_000;
const norm = (t: string) => t.replace(/\s+/g, " ").trim().toLowerCase().slice(0, 60);

export function sortListed(posts: RecentPost[], knownIds: Set<string>, ours: OurPost[]): Sorted {
  const listed = new Set(posts.map((p) => p.remoteId));
  const open = ours.filter((o) => !listed.has(o.remoteId));
  const out: Sorted = { known: [], claims: [], fresh: [] };
  for (const post of posts) {
    if (knownIds.has(post.remoteId)) { out.known.push(post); continue; }
    const at = Date.parse(post.publishedAt);
    const i = norm(post.text) ? open.findIndex((o) => norm(o.text) === norm(post.text) && Math.abs(o.publishedAt.getTime() - at) <= WINDOW_MS) : -1;
    if (i < 0) { out.fresh.push(post); continue; }
    const [mine] = open.splice(i, 1);
    out.claims.push({ variantId: mine.variantId, oldRemoteId: mine.remoteId, post });
  }
  return out;
}

/** A title for a found post: the network's own, else the caption's first line. */
export function foundTitle(post: Pick<RecentPost, "title" | "text">): string {
  const line = (post.title || post.text.split("\n")[0] || "").trim();
  if (!line) return "Untitled post";
  return line.length > 80 ? `${line.slice(0, 79).trimEnd()}…` : line;
}
