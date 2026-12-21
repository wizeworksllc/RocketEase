import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ auth: { api: {} } }));
vi.mock("@/lib/oauth/grants", () => ({ openGrant: async () => null }));

const { mcpAddress, mcpResources, resourceMetadataUrl, resourceOf } = await import("./constants");
const { fitsMcp } = await import("./access");
const { requestOf, resumeAuthorize } = await import("./query");
const { withNext } = await import("@/lib/go-next");
const { GET: protectedResource } = await import("@/app/.well-known/oauth-protected-resource/[[...path]]/route");

beforeEach(() => {
  vi.stubEnv("BETTER_AUTH_URL", "https://app.test");
  vi.stubEnv("MCP_URL", "https://mcp.test");
});
afterEach(() => vi.unstubAllEnvs());

describe("addresses", () => {
  it("uses the MCP host when it has one, and the app's own path when it does not", () => {
    expect(mcpAddress()).toBe("https://mcp.test");
    expect(resourceMetadataUrl("mcp.test")).toBe("https://mcp.test/.well-known/oauth-protected-resource");
    expect(resourceMetadataUrl("app.test")).toBe("https://app.test/.well-known/oauth-protected-resource/api/mcp");
    vi.stubEnv("MCP_URL", "");
    expect(mcpAddress()).toBe("https://app.test/api/mcp");
    expect(mcpResources()).toEqual(["https://app.test/api/mcp"]);
  });

  it("names only our own hosts, whatever Host a caller sends", () => {
    expect(resourceOf("evil.test", "mcp")).toBe("https://app.test/api/mcp");
    expect(resourceOf("mcp.test", "mcp")).toBe("https://mcp.test/mcp");
  });

  it("answers the metadata, and 404 for a path we do not serve", async () => {
    const get = (path: string[]) => protectedResource(new Request("https://mcp.test/x", { headers: { host: "mcp.test" } }), { params: Promise.resolve({ path }) });
    const body = await (await get([])).json();
    expect(body).toMatchObject({ resource: "https://mcp.test", authorization_servers: ["https://app.test/api/auth"], scopes_supported: ["rocketease:mcp", "offline_access"] });
    expect((await get(["other"])).status).toBe(404);
  });
});

describe("fitsMcp", () => {
  const scope = "rocketease:mcp offline_access";
  it("wants our scope and only our addresses", () => {
    expect(fitsMcp({ scope, aud: ["https://mcp.test/"] })).toBe(true);
    expect(fitsMcp({ scope: "offline_access", aud: ["https://mcp.test"] })).toBe(false);
    expect(fitsMcp({ scope, aud: ["https://mcp.test", "https://evil.test"] })).toBe(false);
  });
});

describe("resumeAuthorize", () => {
  it("rebuilds the app's request without the signature or a second sign-in demand", () => {
    const url = resumeAuthorize({ client_id: "c1", redirect_uri: "https://a.test/cb", prompt: "login consent", resource: ["r1", "r2"], sig: "s", exp: "1", ba_iat: "1", ba_param: ["client_id", "sig"] });
    const q = new URL(url!, "https://app.test").searchParams;
    expect(Object.fromEntries(q)).toEqual({ client_id: "c1", redirect_uri: "https://a.test/cb", prompt: "consent", resource: "r2" });
    expect(q.getAll("resource")).toEqual(["r1", "r2"]);
  });
  it("leaves an ordinary visit to /login alone", () => expect(resumeAuthorize({ next: "/app" })).toBeNull());
});

describe("small helpers", () => {
  it("shows the host the browser goes back to", () => {
    expect(requestOf("client_id=c&redirect_uri=https%3A%2F%2Fclaude.ai%2Fcb").returnHost).toBe("claude.ai");
    expect(requestOf("client_id=c&redirect_uri=cursor%3A%2F%2Fanysphere%2Fcb").returnHost).toBe("anysphere");
  });
  it("keeps only a same-site destination between sign-in pages", () => {
    expect(withNext("/signup", "/api/auth/x?a=1&b=2")).toBe("/signup?next=%2Fapi%2Fauth%2Fx%3Fa%3D1%26b%3D2");
    expect(withNext("/signup", "https://evil.test")).toBe("/signup");
  });
});
