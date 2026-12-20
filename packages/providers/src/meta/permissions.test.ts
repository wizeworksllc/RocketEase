import { afterEach, describe, expect, it, vi } from "vitest";
import { createMetaProvider } from "./index";
import { createThreadsProvider } from "../threads";
import { fakeGraph } from "./fake-graph";
import { parseMetaWebhook } from "./webhooks";

const cfg = (approvedScopes = "") => ({ clientId: "test", clientSecret: "test", extra: { approvedScopes } });
const args = { state: "state", redirectUri: "https://example.test", scopes: ["ads_management", "instagram_manage_messages", "threads_manage_replies", "bogus"] };
afterEach(() => vi.unstubAllGlobals());

describe("consent boundary", () => {
  it.each(["", "*", "instagram_basic,instagram_manage_messages", "threads_manage_replies"])("blocks consent without the required base grant (%s)", value => {
    for (const p of [createMetaProvider(cfg(value)), createThreadsProvider(cfg(value))]) {
      expect(p.defaultScopes).toEqual([]);
      expect(() => p.authorizationUrl(args)).toThrow(/approval/);
    }
  });
  it("uses exact grants and ignores injected, deferred and dependent scopes", () => {
    const meta = createMetaProvider(cfg("ads_read,ads_management pages_show_list,instagram_manage_messages, pages_show_list,unknown"));
    expect(new URL(meta.authorizationUrl(args)).searchParams.get("scope")).toBe("pages_show_list");
    expect(meta.networks).toEqual(["facebook"]);
    expect(meta.accessSummary.join(" ")).not.toMatch(/instagram|messages|ad account/i);
    const threads = createThreadsProvider(cfg("threads_basic,threads_manage_replies,threads_keyword_search"));
    expect(new URL(threads.authorizationUrl(args)).searchParams.get("scope")).toBe("threads_basic,threads_keyword_search");
  });
  it("does not imply Instagram DMs from a Messenger grant", async () => {
    const meta = createMetaProvider(cfg("pages_show_list,pages_messaging,instagram_basic,instagram_manage_comments"));
    expect(new URL(meta.authorizationUrl(args)).searchParams.get("scope")).toBe(meta.defaultScopes.join(","));
    expect(meta.defaultScopes).not.toContain("instagram_manage_messages");
    fakeGraph(() => ({ body: { data: [{ id: "fb", name: "Test", instagram_business_account: { id: "ig" } }] } }));
    const [fb, ig] = await meta.listChannels({ accessToken: "t", providerUserId: "u", scopes: meta.defaultScopes });
    expect(fb.capabilities.inbox.messages).toBe(true);
    expect(ig.capabilities.inbox).toMatchObject({ messages: false, comments: true });
    expect(ig.capabilities.ads.import).toBe(false);
    expect(ig.capabilities.formats).toEqual([]);
  });
  it("enables Instagram direct messages independently when explicitly approved", () => {
    const meta = createMetaProvider(cfg("pages_show_list,instagram_basic,instagram_manage_messages"));
    expect(new URL(meta.authorizationUrl(args)).searchParams.get("scope")).toBe("pages_show_list,instagram_basic,instagram_manage_messages");
    expect(meta.accessSummary.join(" ")).toContain("Instagram direct messages");
  });
});

it("separates Instagram delivery from unsend, including repeated and malformed events", () => {
  const delivery = { message: { mid: "m", text: "private" } };
  const deleted = { message: { ...delivery.message, is_deleted: true } };
  const events = parseMetaWebhook(JSON.stringify({ object: "instagram", entry: [{ id: "ig", time: 1700000000000,
    messaging: [delivery, deleted, deleted, { message: { is_deleted: true } }] }] }));
  expect(events.map(e => e.eventId)).toEqual(["ig:msg:m", "ig:unsend:m", "ig:unsend:m"]);
  expect(events[1]).toMatchObject({ kind: "instagram.unsend", payload: { mid: "m" }, occurredAt: "2023-11-14T22:13:20.000Z" });
  expect(JSON.stringify(events.slice(1))).not.toContain("private");
  const changes = parseMetaWebhook(JSON.stringify({ object: "instagram", entry: [{ id: "ig", time: 1700000000,
    changes: [{ field: "messages", value: delivery }, { field: "messages", value: deleted }] }] }));
  expect(changes).toEqual(events.slice(0, 2));
});
