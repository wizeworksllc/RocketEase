import { afterEach, describe, expect, it, vi } from "vitest";
import { findPublication, isPublishId, postUrl, publicationStatus, rememberAttempt, resultFrom } from "./reconcile";
import type { ChannelDescriptor, Credential } from "../types";

const cred: Credential = { accessToken: "tok", scopes: [], providerUserId: "open-1" };
const ch = { remoteId: "open-1", kind: "tiktok_account", network: "tiktok", name: "WizeWorks", handle: "@wizeworks" } as unknown as ChannelDescriptor;

function status(body: unknown) {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } })));
}
afterEach(() => vi.unstubAllGlobals());

describe("tiktok post links", () => {
  it("an Only me post keeps its publish id and gets no link", () => {
    const r = resultFrom({ data: { status: "PUBLISH_COMPLETE" } }, "p_pub_url~v2.77", "@wizeworks", true);
    expect(r).toMatchObject({ remoteId: "p_pub_url~v2.77", url: undefined });
  });

  it("a public post links to /photo/ or /video/ by what it is", () => {
    expect(resultFrom({ data: { publicaly_available_post_id: [7713401] } }, "p_pub_url~v2.77", "@wizeworks", true).url).toBe("https://www.tiktok.com/@wizeworks/photo/7713401");
    expect(postUrl("@wizeworks", "123", false)).toBe("https://www.tiktok.com/@wizeworks/video/123");
    expect(isPublishId("v_pub_file~v2.1")).toBe(true);
    expect(isPublishId("7713401")).toBe(false);
  });
});

describe("tiktok reconcile", () => {
  it("finds a post it started by asking about that publish id", async () => {
    rememberAttempt("key-1", { startedAt: Date.now(), title: "Hi", publishId: "p_pub_url~v2.9", photo: true });
    status({ data: { status: "PROCESSING_DOWNLOAD" }, error: { code: "ok" } });
    expect(await findPublication(cred, ch, "key-1")).toMatchObject({ remoteId: "p_pub_url~v2.9" });
  });

  it("a FAILED publish was not created, so it may be sent again", async () => {
    rememberAttempt("key-2", { startedAt: Date.now(), title: "Hi", publishId: "p_pub_url~v2.10", photo: true });
    status({ data: { status: "FAILED", fail_reason: "file_format_check_failed" }, error: { code: "ok" } });
    expect(await findPublication(cred, ch, "key-2")).toBeNull();
  });

  it("knows nothing about a key it never started", async () => {
    expect(await findPublication(cred, ch, "never")).toBeNull();
  });

  it("reads the status of a post that only has a publish id", async () => {
    status({ data: { status: "PUBLISH_COMPLETE" }, error: { code: "ok" } });
    expect(await publicationStatus(cred, ch, "p_pub_url~v2.9")).toEqual({ state: "published", url: undefined });
  });
});

describe("tiktok drafts", () => {
  it("a post sent to the inbox is a delivered draft with no link", () => {
    const r = resultFrom({ data: { status: "SEND_TO_USER_INBOX" } }, "p_pub_url~v2.5", "@wizeworks", true);
    expect(r).toMatchObject({ remoteId: "p_pub_url~v2.5", url: undefined, delivery: "draft" });
  });
});

describe("tiktok draft ids", () => {
  it("an inbox publish id is a publish id, not a post id", () => {
    expect(isPublishId("p_inbox_url~v2.7713448815977793567")).toBe(true);
    expect(postUrl("@wizeworks", "p_inbox_url~v2.1", true)).toBeUndefined();
  });
});
