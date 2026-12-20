import { afterEach, describe, expect, it, vi } from "vitest";
import { createTikTokProvider } from "./index";
import { capsFor } from "./client";
import type { ChannelDescriptor, Credential } from "../types";

const cfg = { clientId: "key", clientSecret: "secret" };
const tiktok = createTikTokProvider(cfg);
const basic: Credential = { accessToken: "tok", scopes: ["user.info.basic", "video.publish", "video.list"], providerUserId: "open-1" };
/* The TikTok Business sign-in: its own token and its own open_id (business_id). */
const full: Credential = { ...basic, linked: { accessToken: "btok", remoteId: "biz-1", scopes: ["video.list", "comment.list", "comment.list.manage", "user.insights"] } };
const chFor = (c: Credential): ChannelDescriptor => ({ remoteId: "open-1", kind: "tiktok_account", network: "tiktok", name: "Brand", handle: "@brand", capabilities: capsFor(c) });

/* Shapes from the Accounts API references (business/video/list, business/comment/*). */
function stub(routes: Record<string, (init?: RequestInit, url?: string) => { status?: number; body?: unknown }>) {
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

const VIDEOS = { code: 0, message: "OK", data: { videos: [{ item_id: "v1", share_url: "https://www.tiktok.com/@brand/video/v1" }], has_more: false } };
const COMMENTS = { code: 0, message: "OK", data: { comments: [
  { comment_id: "c1", video_id: "v1", text: "Love it", create_time: "1700000100", unique_identifier: "u1", username: "ada", display_name: "Ada", owner: false, replies: 1 },
] } };
const REPLIES = { code: 0, message: "OK", data: { comments: [{ comment_id: "c2", video_id: "v1", text: "Thanks Ada", create_time: "1700000200", owner: true, parent_comment_id: "c1" }] } };

describe("TikTok capabilities derive from granted scopes", () => {
  it("turns comments/reply/audience off without Business Account scopes and explains why", () => {
    const caps = capsFor(basic);
    expect(caps.inbox).toMatchObject({ comments: false, reply: false, messages: false, mentions: false });
    expect(caps.insights.audience).toBe(false);
    expect(caps.reasons?.comments).toMatch(/comment\.list/);
    expect(caps.reasons?.messages).toBeTruthy();
    expect(capsFor(full).inbox).toMatchObject({ comments: true, reply: true });
  });
});

describe("TikTok inbox", () => {
  it("returns nothing when comments are not granted, without calling the API", async () => {
    const calls = stub({});
    expect((await tiktok.fetchInbox!(basic, chFor(basic), {})).items).toEqual([]);
    expect(calls).toHaveLength(0);
  });

  it("maps comments and replies from the Business API under the root comment", async () => {
    stub({ "/business/video/list/": () => ({ body: VIDEOS }), "/business/comment/list/": () => ({ body: COMMENTS }), "/business/comment/reply/list/": () => ({ body: REPLIES }) });
    const page = await tiktok.fetchInbox!(full, chFor(full), {});
    expect(page.items).toHaveLength(2);
    expect(page.items[0]).toMatchObject({ remoteId: "c1", threadRemoteId: "c1", direction: "inbound", author: { handle: "@ada" }, postRemoteId: "v1", postUrl: "https://www.tiktok.com/@brand/video/v1" });
    expect(page.items[1]).toMatchObject({ remoteId: "c2", threadRemoteId: "c1", inReplyToRemoteId: "c1", direction: "outbound", author: { name: "Brand" } });
  });

  it("syncs a new inbound reply after its root comment was already imported", async () => {
    const root = { ...COMMENTS.data.comments[0], replies: 0 };
    const incoming = { ...REPLIES.data.comments[0], owner: false, username: "ada", text: "Another question" };
    const calls = stub({
      "/business/video/list/": () => ({ body: VIDEOS }),
      "/business/comment/list/": () => ({ body: { code: 0, data: { comments: [root] } } }),
      "/business/comment/reply/list/": () => ({ body: { code: 0, data: { comments: [incoming] } } }),
    });
    const ch = chFor(full);
    const first = await tiktok.fetchInbox!(full, ch, {});
    expect(first.items.map(i => i.remoteId)).toEqual(["c1"]);
    root.replies++;
    const next = await tiktok.fetchInbox!(full, ch, { since: first.items[0].occurredAt, cursor: first.cursor });
    expect(next.items).toMatchObject([{ remoteId: "c2", direction: "inbound", threadRemoteId: "c1", postRemoteId: "v1" }]);
    const unchanged = await tiktok.fetchInbox!(full, ch, { since: next.items[0].occurredAt, cursor: next.cursor });
    expect(unchanged.items).toEqual([]);
    expect(calls.filter(c => c.url.includes("/business/comment/reply/list/"))).toHaveLength(1);
  });

  it("rechecks an unchanged count after a reply was replaced, even if a newer thread synced", async () => {
    const reply = { ...REPLIES.data.comments[0] };
    stub({
      "/business/video/list/": () => ({ body: VIDEOS }),
      "/business/comment/list/": () => ({ body: COMMENTS }),
      "/business/comment/reply/list/": () => ({ body: { code: 0, data: { comments: [reply] } } }),
    });
    const clock = vi.spyOn(Date, "now");
    try {
      clock.mockReturnValue(1700000200000);
      const first = await tiktok.fetchInbox!(full, chFor(full), {});
      reply.comment_id = "replacement";
      reply.create_time = "1700000300";
      clock.mockReturnValue(1700001200000);
      const next = await tiktok.fetchInbox!(full, chFor(full), {
        since: new Date(1700000400000).toISOString(), cursor: first.cursor,
      });
      expect(next.items.map(i => i.remoteId)).toEqual(["replacement"]);
    } finally {
      clock.mockRestore();
    }
  });

  it("surfaces a failed reply read so the worker cannot advance past missing replies", async () => {
    stub({
      "/business/video/list/": () => ({ body: VIDEOS }),
      "/business/comment/list/": () => ({ body: COMMENTS }),
      "/business/comment/reply/list/": () => ({ body: { code: 40100, message: "Access token expired" } }),
    });
    await expect(tiktok.fetchInbox!(full, chFor(full), {})).rejects.toMatchObject({ category: "permission", providerCode: "40100" });
  });

  it("calls the Accounts API with the Business token and business_id, never the Login Kit ones", async () => {
    const calls = stub({ "/business/video/list/": () => ({ body: VIDEOS }), "/business/comment/list/": () => ({ body: { code: 0, data: { comments: [] } } }) });
    await tiktok.fetchInbox!(full, chFor(full), {});
    for (const c of calls) {
      expect(new Headers(c.init?.headers).get("Access-Token")).toBe("btok");
      expect(new URL(c.url).searchParams.get("business_id")).toBe("biz-1");
    }
    expect(new URL(calls[1].url).searchParams.get("sort_order")).toBe("desc");
  });

  it("switches comments off with the reason when the Business sign-in broke", async () => {
    const broken: Credential = { ...full, linked: { ...full.linked!, error: "Access token expired" } };
    const caps = capsFor(broken);
    expect(caps.inbox).toMatchObject({ comments: false, reply: false });
    expect(caps.reasons?.comments).toMatch(/stopped working: Access token expired/);
    const calls = stub({});
    await expect(tiktok.fetchInbox!(broken, chFor(full), {})).rejects.toMatchObject({ category: "permission", providerCode: "linked_grant_missing" });
    expect(calls.filter((c) => c.url.includes("/business/comment/"))).toHaveLength(0);
  });

  it("replies via comment/reply/create with the post id, resolving it from the thread when absent", async () => {
    const calls = stub({ "/business/video/list/": () => ({ body: VIDEOS }), "/business/comment/list/": () => ({ body: COMMENTS }), "/business/comment/reply/create/": () => ({ body: { code: 0, message: "OK", data: { comment_id: "c9" } } }) });
    const r = await tiktok.reply!(full, chFor(full), { kind: "comment", threadRemoteId: "c1", text: "hi", idempotencyKey: "k", postRemoteId: "v1" });
    expect(r.remoteId).toBe("c9");
    expect(JSON.parse(String(calls[0].init?.body))).toMatchObject({ business_id: "biz-1", video_id: "v1", comment_id: "c1", text: "hi" });
    const r2 = await tiktok.reply!(full, chFor(full), { kind: "comment", threadRemoteId: "c1", text: "hi", idempotencyKey: "k2" });
    expect(r2.remoteId).toBe("c9");
    await expect(tiktok.reply!(basic, chFor(basic), { kind: "comment", threadRemoteId: "c1", text: "hi", idempotencyKey: "k3" })).rejects.toMatchObject({ category: "permission" });
  });

  it("maps Business API auth failures to permission and reconciles ambiguous replies structurally", async () => {
    stub({ "/business/video/list/": () => ({ body: VIDEOS }), "/business/comment/list/": () => ({ body: { code: 40100, message: "Access token expired" } }) });
    await expect(tiktok.fetchInbox!(full, chFor(full), {})).rejects.toMatchObject({ category: "permission", providerCode: "40100" });
    const fresh = Math.floor(Date.now() / 1000) - 30;
    const lookup = { kind: "comment" as const, threadRemoteId: "c1", postRemoteId: "v1", text: "thanks!", idempotencyKey: "k", sentAfter: new Date(Date.now() - 120_000).toISOString() };
    stub({ "/business/comment/reply/list/": () => ({ body: { code: 0, data: { comments: [{ comment_id: "c5", text: "thanks!", create_time: fresh, owner: true }] } } }) });
    expect(await tiktok.findReply!(full, chFor(full), lookup)).toMatchObject({ remoteId: "c5" });
    expect(await tiktok.findReply!(full, chFor(full), { ...lookup, text: "different" })).toBeNull();
    expect(await tiktok.findReply!(full, chFor(full), { ...lookup, sentAfter: new Date().toISOString() })).toBeNull();
  });

  it("healthCheck probes user info and lists missing scopes", async () => {
    stub({ "/user/info/": () => ({ body: { data: { user: { open_id: "open-1" } }, error: { code: "ok" } } }) });
    expect(await tiktok.healthCheck!({ ...basic, scopes: ["user.info.basic"] }, chFor(basic))).toMatchObject({ tokenOk: true, permissionsOk: false, missingScopes: ["video.publish"] });
    stub({ "/user/info/": () => ({ status: 401, body: { error: { code: "access_token_invalid", message: "bad" } } }) });
    expect(await tiktok.healthCheck!(full, chFor(full))).toMatchObject({ tokenOk: false });
  });

  it("keeps the token endpoint's own reason when it refuses a code", async () => {
    stub({ "/oauth/token/": () => ({ status: 401, body: { error: "invalid_client", error_description: "Client secret is invalid.", log_id: "L1" } }) });
    await expect(tiktok.exchangeCode("code", "https://x/cb")).rejects.toMatchObject({ message: "invalid_client: Client secret is invalid.", providerCode: "invalid_client" });
  });
});
