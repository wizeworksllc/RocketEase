import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const ctx = { keyId: "k1", keyName: "Agent", organizationId: "org1", workspaceId: "ws1", workspaceName: "Acme", timezone: "UTC", actorUserId: "u1", role: "admin", grants: [], scopes: [] };

vi.mock("@/lib/api/auth", async () => {
  const { unauthorized } = await import("./errors");
  return {
    authenticateApi: async (req: Request) => {
      if (req.headers.get("authorization") !== "Bearer rke_good") throw unauthorized("Invalid or revoked API key.");
      return ctx;
    },
  };
});

const { POST } = await import("@/app/api/mcp/route");

const HEADERS = { "content-type": "application/json", accept: "application/json, text/event-stream" };
const rpc = (method: string, params: unknown, auth = "Bearer rke_good") =>
  POST(new Request("https://rke.test/api/mcp", { method: "POST", headers: { ...HEADERS, authorization: auth }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }));
const init = { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "0" } };

afterEach(() => vi.unstubAllGlobals());

describe("POST /api/mcp", () => {
  it("refuses a bad key before any MCP work, with a Bearer challenge", async () => {
    const res = await rpc("initialize", init, "Bearer rke_bad");
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toContain("Bearer");
  });

  it("answers initialize as the rocketease server", async () => {
    const res = await rpc("initialize", init);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.result.serverInfo.name).toBe("rocketease");
  });

  it("lists the same tools as the stdio server", async () => {
    const body = await (await rpc("tools/list", {})).json();
    const names = body.result.tools.map((t: { name: string }) => t.name);
    expect(names).toEqual(expect.arrayContaining(["get_capabilities", "create_draft", "submit_for_approval", "draft_reply", "get_metrics"]));
    expect(names).not.toContain("publish");
  });

  it("calls the public API on this process with the caller's own key", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ workspace: { id: "ws1" } }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const body = await (await rpc("tools/call", { name: "get_capabilities", arguments: {} })).json();
    const [url, opts] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
    expect(String(url)).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/api\/v1\/workspace$/);
    expect((opts.headers as Record<string, string>).authorization).toBe("Bearer rke_good");
    expect(body.result.content[0].text).toContain("ws1");
  });
});
