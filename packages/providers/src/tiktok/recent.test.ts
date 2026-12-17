import { afterEach, describe, expect, it, vi } from "vitest";
import { listRecentPosts } from "./recent";
import type { Credential } from "../types";

const cred: Credential = { accessToken: "tok", scopes: ["video.list"], providerUserId: "open-1" };
const at = (iso: string) => Date.parse(iso) / 1000;
afterEach(() => vi.unstubAllGlobals());

function stubPages(pages: { videos: object[]; cursor?: number; has_more: boolean }[]) {
  const bodies: Record<string, unknown>[] = [];
  vi.stubGlobal("fetch", vi.fn(async (_url: string | URL, init?: RequestInit) => {
    bodies.push(JSON.parse(String(init?.body)));
    return Response.json({ data: pages[bodies.length - 1], error: { code: "ok" } });
  }));
  return bodies;
}

describe("TikTok recent posts (video.list)", () => {
  it("maps a video to a post with its lifetime totals", async () => {
    stubPages([{ videos: [{ id: "730", create_time: at("2026-12-15T10:00:00Z"), video_description: "From my phone", share_url: "https://www.tiktok.com/@a/video/730", cover_image_url: "https://cdn/x.jpg", duration: 12, view_count: 50, like_count: 4 }], has_more: false }]);
    const [p] = await listRecentPosts(cred, { since: "2026-12-01T00:00:00Z", day: "2026-12-16" });
    expect(p).toMatchObject({ remoteId: "730", text: "From my phone", format: "video", publishedAt: "2026-12-15T10:00:00.000Z", coverUrl: "https://cdn/x.jpg", durationSeconds: 12 });
    expect(p.facts).toEqual([
      { entity: "post", remoteId: "730", metric: "video_views", day: "2026-12-16", value: 50, source: "tiktok.video.view_count" },
      { entity: "post", remoteId: "730", metric: "reactions", day: "2026-12-16", value: 4, source: "tiktok.video.like_count" },
    ]);
  });

  it("pages with the cursor TikTok returns and stops once a page reaches past `since`", async () => {
    const bodies = stubPages([
      { videos: [{ id: "3", create_time: at("2026-12-10T00:00:00Z") }], cursor: 1765324800000, has_more: true },
      { videos: [{ id: "2", create_time: at("2026-12-05T00:00:00Z") }, { id: "1", create_time: at("2026-11-20T00:00:00Z") }], cursor: 1763596800000, has_more: true },
    ]);
    const posts = await listRecentPosts(cred, { since: "2026-12-01T00:00:00Z", day: "2026-12-16" });
    expect(posts.map((p) => p.remoteId)).toEqual(["3", "2"]);
    expect(bodies).toEqual([{ max_count: 20 }, { max_count: 20, cursor: 1765324800000 }]);
  });
});
