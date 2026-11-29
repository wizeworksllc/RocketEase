import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeGraph } from "./fake-graph";
import { GRAPH_HOST, graphRead } from "./read";
import { createMetaProvider } from "./index";

afterEach(() => vi.unstubAllGlobals());

const answerWith = (body: unknown, status = 200) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } })));

describe("graphRead", () => {
  it("sends one batch item to the bare host and returns the inner answer", async () => {
    const calls = fakeGraph(() => ({ status: 400, body: { error: { message: "(#100) nope", code: 100 } } }));
    const res = await graphRead("/123/feed", { fields: "id", after: undefined }, "tok", "shh");
    expect(res).toMatchObject({ status: 400, body: { error: { code: 100 } } });
    expect(calls[0].url).toBe(`${GRAPH_HOST}/v21.0/123/feed?fields=id`);
  });

  it("sends no proof without an app secret", async () => {
    const calls = fakeGraph(() => ({ body: {} }));
    await graphRead("/me", {}, "tok");
    const call = calls[0];
    expect(call.form.has("appsecret_proof")).toBe(false);
    expect(call.url).toBe(`${GRAPH_HOST}/v21.0/me`);
  });

  it("passes an error on the batch itself through, as a plain GET would", async () => {
    answerWith({ error: { message: "Invalid OAuth access token.", code: 190 } }, 400);
    expect(await graphRead("/me", {}, "tok", "shh")).toMatchObject({ status: 400, body: { error: { code: 190 } } });
  });

  it("treats a timed-out item or an unexpected shape as a temporary failure", async () => {
    answerWith([null]);
    await expect(graphRead("/me", {}, "tok", "shh")).rejects.toMatchObject({ category: "temporary" });
    answerWith({ id: "1" });
    await expect(graphRead("/me", {}, "tok", "shh")).rejects.toMatchObject({ category: "temporary" });
  });

  it("never calls a failed read ambiguous, though it travels as a POST", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("socket hang up"))));
    await expect(graphRead("/me", {}, "tok", "shh")).rejects.toMatchObject({ category: "temporary", ambiguous: false });
  });
});

describe("Meta token exchange", () => {
  it("posts client_secret in the body, never the URL", async () => {
    const calls = fakeGraph(({ url }) => ({ body: url.endsWith("/oauth/access_token") ? { access_token: "long", expires_in: 60 } : { id: "me", data: [] } }));
    await createMetaProvider({ clientId: "app", clientSecret: "shh" }).exchangeCode("code1", "https://app.test/cb");
    const tokenCalls = calls.filter((c) => c.url.includes("/oauth/access_token"));
    expect(tokenCalls).toHaveLength(2);
    for (const c of tokenCalls) {
      expect(c.method).toBe("POST");
      expect(c.url).not.toContain("client_secret");
      expect(c.form.get("client_secret")).toBe("shh");
    }
  });
});
