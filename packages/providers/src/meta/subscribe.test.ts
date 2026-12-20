import { afterEach, describe, expect, it, vi } from "vitest";
import { createMetaProvider } from "./index";
import { FB_CAPS, IG_CAPS } from "./graph";
import { fakeGraph } from "./fake-graph";
import type { ChannelDescriptor, Credential } from "../types";

const meta = createMetaProvider({ clientId: "app", clientSecret: "shh" });
const cred: Credential = { accessToken: "user-tok", scopes: ["pages_manage_metadata", "pages_messaging"], providerUserId: "me" };
const page: ChannelDescriptor = { remoteId: "page1", kind: "facebook_page", network: "facebook", name: "Acme", channelToken: "page-tok", capabilities: FB_CAPS() };
const ig: ChannelDescriptor = { remoteId: "ig1", kind: "instagram_business", network: "instagram", name: "Acme", channelToken: "page-tok", capabilities: IG_CAPS() };

afterEach(() => vi.unstubAllGlobals());

describe("Meta webhook subscription", () => {
  it("subscribes the Page to the fields the webhook parser handles, with the Page token", async () => {
    const calls = fakeGraph(() => ({ body: { success: true } }));
    await meta.subscribeWebhooks!(cred, page);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toMatch(/\/page1\/subscribed_apps$/);
    expect(calls[0].method).toBe("POST");
    expect(calls[0].form.get("subscribed_fields")).toBe("feed,mention,messages");
    expect(calls[0].headers.Authorization).toBe("Bearer page-tok");
  });

  it("subscribes an Instagram account's linked Page, found from the Page token", async () => {
    const calls = fakeGraph((c) => ({ body: c.url.includes("/me") ? { id: "page9" } : { success: true } }));
    await meta.subscribeWebhooks!(cred, ig);
    expect(calls.map((c) => c.url.replace(/^.*v21\.0/, ""))).toEqual(["/me?fields=id", "/page9/subscribed_apps"]);
  });

  it("refuses to call an unconfirmed subscription done", async () => {
    fakeGraph(() => ({ body: {} }));
    await expect(meta.subscribeWebhooks!(cred, page)).rejects.toThrow(/did not confirm/);
  });
});

describe("Meta inbox poll when the DM read is refused", () => {
  it("keeps the comments and reports the refusal in Meta's words", async () => {
    fakeGraph((c) => (c.url.includes("/conversations") ? { status: 400, body: { error: { message: "(#200) Missing permission", code: 200 } } } : { body: { data: [] } }));
    const res = await meta.fetchInbox!(cred, page, {});
    expect(res.items).toEqual([]);
    expect(res.problems).toEqual(["Messages: (#200) Missing permission"]);
  });
});
