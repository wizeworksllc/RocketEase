import { afterEach, describe, expect, it, vi } from "vitest";
import { createTikTokProvider } from "./index";
import { createBusinessSignIn, refreshLinked } from "./business-auth";
import { fetchInsights } from "./insights";
import { capsFor } from "./client";
import type { ChannelDescriptor, Credential, LinkedGrant } from "../types";

/* Fake answers follow accounts-api-authentication/v1.3 and get-profile-data-of-a-tiktok-account/v1.3. */
const cfg = { clientId: "key", clientSecret: "secret", extra: { businessAppId: "biz-app", businessSecret: "biz-secret", businessRedirectUri: "https://app.test/api/connect/tiktok-business/callback/" } };
const TOKEN = { code: 0, message: "OK", request_id: "r1", data: { access_token: "btok", expires_in: 86400, open_id: "biz-1", refresh_token: "bref", refresh_token_expires_in: 31536000, scope: "user.info.basic,video.list,comment.list,comment.list.manage,user.insights", token_type: "Bearer" } };

type Route = (init?: RequestInit, url?: string) => { status?: number; body?: unknown };
function stub(routes: Record<string, Route>) {
  const calls: { url: string; init?: RequestInit }[] = [];
  vi.stubGlobal("fetch", vi.fn(async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    const key = Object.keys(routes).find((k) => url.includes(k));
    const r = key ? routes[key](init, url) : { status: 404, body: {} };
    return new Response(JSON.stringify(r.body ?? {}), { status: r.status ?? 200, headers: { "content-type": "application/json" } });
  }));
  return calls;
}
afterEach(() => vi.unstubAllGlobals());

const grant = (over: Partial<LinkedGrant> = {}): LinkedGrant => ({ accessToken: "old", refreshToken: "bref", expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(), scopes: ["comment.list"], remoteId: "biz-1", ...over });

describe("TikTok Business sign-in", () => {
  it("is offered only when the Business app is fully configured", () => {
    expect(createBusinessSignIn({ clientId: "key", clientSecret: "secret" })).toBeUndefined();
    expect(createBusinessSignIn({ ...cfg, extra: { ...cfg.extra, businessSecret: "" } })).toBeUndefined();
    expect(createTikTokProvider(cfg).linkedSignIn).toBeDefined();
  });

  it("builds the account-holder authorization URL with our redirect URL and scopes", () => {
    const u = new URL(createBusinessSignIn(cfg)!.authorizationUrl("st.1"));
    expect(u.origin + u.pathname).toBe("https://www.tiktok.com/v2/auth/authorize/");
    expect(u.searchParams.get("client_key")).toBe("biz-app");
    expect(u.searchParams.get("response_type")).toBe("code");
    expect(u.searchParams.get("scope")!.split(",")).toEqual(["user.info.basic", "user.info.username", "video.list", "comment.list", "comment.list.manage", "user.insights"]);
    expect(u.searchParams.get("redirect_uri")).toBe("https://app.test/api/connect/tiktok-business/callback/");
    expect(u.searchParams.get("state")).toBe("st.1");
  });

  it("swaps auth_code for a grant with a JSON body and the slash-ended redirect URL", async () => {
    const calls = stub({ "/tt_user/oauth2/token/": () => ({ body: TOKEN }) });
    const g = await createBusinessSignIn(cfg)!.exchangeCode("ac-1");
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({ client_id: "biz-app", client_secret: "biz-secret", grant_type: "authorization_code", auth_code: "ac-1", redirect_uri: "https://app.test/api/connect/tiktok-business/callback/" });
    expect(g).toMatchObject({ accessToken: "btok", refreshToken: "bref", remoteId: "biz-1", scopes: ["user.info.basic", "video.list", "comment.list", "comment.list.manage", "user.insights"] });
    expect(Date.parse(g.expiresAt!)).toBeGreaterThan(Date.now() + 86_000_000);
  });

  it("keeps TikTok's reason when the code is refused", async () => {
    stub({ "/tt_user/oauth2/token/": () => ({ body: { code: 40001, message: "auth_code is expired" } }) });
    await expect(createBusinessSignIn(cfg)!.exchangeCode("old")).rejects.toMatchObject({ message: "auth_code is expired", category: "validation" });
  });

  it("asks for the username only when user.info.username was granted", async () => {
    const calls = stub({ "/business/get/": () => ({ body: { code: 0, data: { username: "brand", display_name: "Brand" } } }) });
    const s = createBusinessSignIn(cfg)!;
    expect(await s.identity(grant({ scopes: ["user.info.basic", "user.info.username"] }))).toEqual({ username: "brand", displayName: "Brand" });
    await s.identity(grant({ scopes: ["user.info.basic"] }));
    expect(new URL(calls[1].url).searchParams.get("fields")).toBe('["display_name"]');
    expect(new URL(calls[0].url).searchParams.get("business_id")).toBe("biz-1");
  });
});

describe("TikTok Business grant renewal", () => {
  it("leaves a grant alone while it has more than an hour left", async () => {
    const calls = stub({});
    const g = grant({ expiresAt: new Date(Date.now() + 5 * 3_600_000).toISOString() });
    expect(await refreshLinked(cfg, g)).toBe(g);
    expect(calls).toHaveLength(0);
  });

  it("renews near expiry and keeps the old scopes when TikTok sends none", async () => {
    const calls = stub({ "/tt_user/oauth2/refresh_token/": () => ({ body: { ...TOKEN, data: { ...TOKEN.data, access_token: "new", scope: "" } } }) });
    const g = await refreshLinked(cfg, grant());
    expect(JSON.parse(String(calls[0].init?.body))).toMatchObject({ grant_type: "refresh_token", refresh_token: "bref", client_id: "biz-app" });
    expect(g).toMatchObject({ accessToken: "new", scopes: ["comment.list"], remoteId: "biz-1" });
  });

  it("marks the grant broken on a refusal, and never throws, so publishing keeps working", async () => {
    stub({ "/tt_user/oauth2/refresh_token/": () => ({ body: { code: 40105, message: "refresh_token is invalid" } }) });
    expect(await refreshLinked(cfg, grant())).toMatchObject({ error: "refresh_token is invalid" });
    stub({ "/tt_user/oauth2/refresh_token/": () => ({ status: 503, body: { code: 50002, message: "busy" } }) });
    expect((await refreshLinked(cfg, grant()))?.error).toBeUndefined();
  });

  it("renews both tokens through the adapter's refresh", async () => {
    stub({ "/oauth/token/": () => ({ body: { access_token: "lk2", refresh_token: "lkr2", expires_in: 86400, open_id: "open-1" } }), "/tt_user/oauth2/refresh_token/": () => ({ body: TOKEN }) });
    const cred: Credential = { accessToken: "lk1", refreshToken: "lkr1", scopes: [], providerUserId: "open-1", linked: grant() };
    const next = await createTikTokProvider(cfg).refresh(cred);
    expect(next).toMatchObject({ accessToken: "lk2", linked: { accessToken: "btok", remoteId: "biz-1" } });
  });
});

describe("TikTok Business daily insights", () => {
  it("reads one row per day from `metrics` with the Business token", async () => {
    const cred: Credential = { accessToken: "lk", scopes: [], providerUserId: "open-1", linked: grant({ scopes: ["user.insights"] }) };
    const ch = { remoteId: "open-1", network: "tiktok", capabilities: capsFor(cred) } as unknown as ChannelDescriptor;
    const calls = stub({
      "/business/get/": () => ({ body: { code: 0, data: { metrics: [{ date: "2026-12-14", video_views: 30, unique_video_views: 12, likes: 4, comments: 1, shares: 0, daily_total_followers: 2, profile_views: 9 }] } } }),
      "/user/info/": () => ({ body: { data: { user: { follower_count: 7 } }, error: { code: "ok" } } }),
    });
    const today = new Date().toISOString().slice(0, 10);
    const page = await fetchInsights(cred, ch, { since: "2020-01-01", until: today });
    const biz = calls.find((c) => c.url.includes("/business/get/"))!;
    expect(new Headers(biz.init?.headers).get("Access-Token")).toBe("old");
    expect(new URL(biz.url).searchParams.get("start_date")! >= new Date(Date.now() - 61 * 86_400_000).toISOString().slice(0, 10)).toBe(true);
    const day = page.facts.filter((f) => f.day === "2026-12-14").map((f) => [f.metric, f.value]);
    expect(day).toEqual([["video_views", 30], ["reach", 12], ["reactions", 4], ["comments", 1], ["shares", 0], ["follower_gain", 2]]);
    expect(page.facts).toContainEqual(expect.objectContaining({ metric: "followers", value: 7, source: "tiktok.user.follower_count" }));
  });
});
