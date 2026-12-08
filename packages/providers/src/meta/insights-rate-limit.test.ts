import { beforeEach, describe, expect, it, vi } from "vitest";
import { mapGraphError } from "./graph";

const graph = vi.hoisted(() => vi.fn());
vi.mock("./graph", async (orig) => ({ ...(await orig<typeof import("./graph")>()), graph }));

const { fetchInsights } = await import("./insights");

const cfg = { clientId: "x", clientSecret: "y", redirectUri: "z" } as never;
const cred = { accessToken: "tok" } as never;
const page = { id: "c1", remoteId: "123", kind: "facebook_page" } as never;
const req = { since: "2026-08-01", until: "2026-08-07", postRemoteIds: ["p1", "p2", "p3"] };

/** The production log line, 2026-12-08: no code survived into the log, so none here. */
const pageInsightsLimited = () => mapGraphError(400, { error: { message: "Page Insights is temporarily rate limited. Please try again later." } });

beforeEach(() => {
  graph.mockReset();
});

describe("Meta rate limits", () => {
  it("are rate limits whether Meta sends a known code or only its words", () => {
    expect(pageInsightsLimited().category).toBe("rate_limit");
    expect(mapGraphError(400, { error: { message: "x", code: 80001 } }).category).toBe("rate_limit");
    expect(mapGraphError(400, { error: { message: "x", code: 80004 } }).category).toBe("rate_limit");
    expect(mapGraphError(400, { error: { message: "(#100) bad metric", code: 100 } }).category).toBe("validation");
  });

  it("do not match a word that only ends in 'rate', nor override a permission or policy code", () => {
    expect(mapGraphError(400, { error: { message: "(#100) a separate limit applies", code: 100 } }).category).toBe("validation");
    expect(mapGraphError(403, { error: { message: "rate limit on this permission", code: 10 } }).category).toBe("permission");
    expect(mapGraphError(400, { error: { message: "rate limited for policy", code: 368 } }).category).toBe("policy");
  });

  it("stop the pull at the first post that is limited, instead of asking every post", async () => {
    graph.mockImplementation(async (path: string) => {
      if (path === "/123/insights") return { data: [] };
      throw pageInsightsLimited();
    });

    await expect(fetchInsights(cfg, cred, page, req)).rejects.toMatchObject({ category: "rate_limit" });
    expect(graph.mock.calls.filter((c) => String(c[0]).startsWith("/p"))).toHaveLength(1);
  });

  it("still let a post that fails for another reason be skipped", async () => {
    graph.mockImplementation(async (path: string) => {
      if (path === "/p1/insights") throw mapGraphError(404, { error: { message: "gone", code: 803 } });
      return { data: [] };
    });

    await expect(fetchInsights(cfg, cred, page, req)).resolves.toMatchObject({ facts: [] });
  });
});
