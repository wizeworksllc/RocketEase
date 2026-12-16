import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchInsights } from "./insights";
import type { ChannelDescriptor, Credential } from "../types";

const cred: Credential = { accessToken: "tok", scopes: ["user.info.stats", "video.list"], providerUserId: "open-1" };
const ch = { remoteId: "open-1", network: "tiktok", capabilities: { insights: { organic: true, audience: false } } } as unknown as ChannelDescriptor;
afterEach(() => vi.unstubAllGlobals());

describe("TikTok insights", () => {
  it("asks for stats only on real video ids, never on an Only-me publish_id", async () => {
    const bodies: unknown[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/video/query/")) {
        bodies.push(JSON.parse(String(init?.body)));
        return Response.json({ data: { videos: [{ id: "7300000000000000001", view_count: 42 }] }, error: { code: "ok" } });
      }
      return Response.json({ data: { user: { follower_count: 5 } }, error: { code: "ok" } });
    }));
    const page = await fetchInsights(cred, ch, { since: "2026-12-01", until: "2026-12-16", postRemoteIds: ["v_pub_file~v2.123", "7300000000000000001"] });
    expect(bodies).toEqual([{ filters: { video_ids: ["7300000000000000001"] } }]);
    expect(page.facts).toContainEqual(expect.objectContaining({ entity: "post", remoteId: "7300000000000000001", metric: "video_views", value: 42 }));
  });

  it("makes no stats call when every post is a publish_id", async () => {
    const urls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL) => { urls.push(String(input)); return Response.json({ data: { user: { follower_count: 5 } }, error: { code: "ok" } }); }));
    await fetchInsights(cred, ch, { since: "2026-12-01", until: "2026-12-16", postRemoteIds: ["p_pub_url~v2.9"] });
    expect(urls.some((u) => u.includes("/video/query/"))).toBe(false);
  });
});
