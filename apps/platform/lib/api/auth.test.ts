import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimits } from "@/lib/reports/rate-limit";

const state = {
  key: null as Record<string, unknown> | null,
  workspace: { id: "ws1", name: "Acme", timezone: "UTC", archivedAt: null } as Record<string, unknown> | null,
  membership: { role: "admin", grants: [] } as Record<string, unknown> | null,
  updates: [] as unknown[],
  /** What an app's token opens, and the workspaces its person is in now. */
  grant: null as Record<string, unknown> | null,
  memberships: [] as Record<string, unknown>[],
};

// `server-only` is a bundler marker; it has no node resolution in tests.
vi.mock("server-only", () => ({}));

vi.mock("@/db", () => ({
  db: {
    query: {
      apiKey: { findFirst: async () => state.key },
      workspace: { findFirst: async () => state.workspace },
      workspaceMembership: { findFirst: async () => state.membership },
    },
    select: () => { const q = { from: () => q, innerJoin: () => q, where: () => q, orderBy: async () => state.memberships }; return q; },
    update: () => ({ set: (v: unknown) => ({ where: async () => state.updates.push(v) }) }),
  },
}));

vi.mock("@/lib/oauth/access", () => ({ grantOfToken: async () => state.grant }));

const { authenticateApi, requireScope, idempotencyKey, API_RATE_LIMIT } = await import("./auth");
const { ApiError } = await import("./errors");
const { hashApiKey } = await import("./keys");

const RAW = "rke_test-token";
const liveKey = () => ({ id: "k1", keyHash: hashApiKey(RAW), organizationId: "org1", workspaceId: "ws1", name: "Agent", scopes: ["content.create"], createdByUserId: "u1", revokedAt: null });
const req = (headers: Record<string, string> = {}) => new Request("https://rke.test/api/v1/workspace", { headers });

beforeEach(() => {
  resetRateLimits();
  state.key = liveKey();
  state.workspace = { id: "ws1", name: "Acme", timezone: "UTC", archivedAt: null };
  state.membership = { role: "admin", grants: [] };
  state.updates = [];
});

describe("authenticateApi", () => {
  it("rejects a request with no bearer token", async () => {
    await expect(authenticateApi(req())).rejects.toMatchObject({ status: 401, code: "unauthorized" });
  });

  it("rejects an unknown or revoked key", async () => {
    state.key = null;
    await expect(authenticateApi(req({ authorization: `Bearer ${RAW}` }))).rejects.toMatchObject({ status: 401 });
  });

  it("resolves the workspace and records lastUsedAt", async () => {
    const ctx = await authenticateApi(req({ authorization: `Bearer ${RAW}` }));
    expect(ctx).toMatchObject({ workspaceId: "ws1", organizationId: "org1", actorUserId: "u1", role: "admin", scopes: ["content.create"] });
    expect(state.updates).toHaveLength(1);
    expect((state.updates[0] as { lastUsedAt: Date }).lastUsedAt).toBeInstanceOf(Date);
  });

  it("refuses a key whose creator lost access", async () => {
    state.membership = null;
    await expect(authenticateApi(req({ authorization: `Bearer ${RAW}` }))).rejects.toMatchObject({ status: 403, code: "forbidden" });
  });

  it("rate limits per key with a Retry-After", async () => {
    const r = req({ authorization: `Bearer ${RAW}` });
    for (let i = 0; i < API_RATE_LIMIT; i++) await authenticateApi(r);
    const err = await authenticateApi(r).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(429);
    expect(Number(err.headers["retry-after"])).toBeGreaterThan(0);
  });
});

describe("authenticateApi with a connected app", () => {
  const TOKEN = { authorization: "Bearer rke_at_token" };
  const ws = (id: string, name: string, role = "admin") => ({ id, name, timezone: "UTC", organizationId: "org1", role, grants: [] });
  const grant = (over = {}) => ({ id: "g1", userId: "u1", appName: "Claude", scopes: ["content.create"], allWorkspaces: false, workspaceIds: ["ws1", "ws2"], excludedWorkspaceIds: [], ...over });
  beforeEach(() => {
    state.grant = grant();
    state.memberships = [ws("ws1", "Acme"), ws("ws2", "Café 東京", "viewer"), ws("ws3", "Other")];
  });

  it("refuses a token whose grant ended", async () => {
    state.grant = null;
    await expect(authenticateApi(req(TOKEN))).rejects.toMatchObject({ status: 401 });
  });

  it("asks which workspace when the grant covers several, and never guesses", async () => {
    await expect(authenticateApi(req(TOKEN))).rejects.toThrow(/several workspaces.*Acme \(ws1\)/);
  });

  it("finds the workspace by id or by its encoded name, with that workspace's own role", async () => {
    expect(await authenticateApi(req({ ...TOKEN, "x-rocketease-workspace": "ws1" }))).toMatchObject({ workspaceId: "ws1", role: "admin", keyId: "app_g1", keyName: "Claude" });
    expect(await authenticateApi(req({ ...TOKEN, "x-rocketease-workspace": encodeURIComponent("café 東京") }))).toMatchObject({ workspaceId: "ws2", role: "viewer" });
  });

  it("does not open a workspace the person did not pick, or was removed from", async () => {
    const err = await authenticateApi(req({ ...TOKEN, "x-rocketease-workspace": "ws3" })).catch((e) => e);
    expect(err).toMatchObject({ status: 404 });
    expect(err.message).not.toContain("Other");
    state.memberships = [];
    await expect(authenticateApi(req(TOKEN))).rejects.toMatchObject({ status: 403 });
  });

  it("covers new workspaces with `all`, except one an admin took it out of", async () => {
    state.grant = grant({ allWorkspaces: true, workspaceIds: [], excludedWorkspaceIds: ["ws1"] });
    expect(await authenticateApi(req({ ...TOKEN, "x-rocketease-workspace": "Other" }))).toMatchObject({ workspaceId: "ws3" });
    await expect(authenticateApi(req({ ...TOKEN, "x-rocketease-workspace": "ws1" }))).rejects.toMatchObject({ status: 404 });
  });
});

describe("requireScope", () => {
  const ctx = { keyId: "k1", keyName: "Agent", organizationId: "org1", workspaceId: "ws1", workspaceName: "Acme", timezone: "UTC", actorUserId: "u1", role: "admin" as const, grants: [], scopes: ["content.create" as const] };

  it("allows a scope the key carries and the role holds", () => {
    expect(() => requireScope(ctx, "content.create")).not.toThrow();
  });

  it("denies a capability the key was not scoped for", () => {
    expect(() => requireScope(ctx, "content.publish")).toThrow(/not scoped/);
  });

  it("denies a scoped capability the role has since lost", () => {
    expect(() => requireScope({ ...ctx, role: "viewer", scopes: ["content.create"] }, "content.create")).toThrow(/can no longer/);
  });
});

describe("idempotencyKey", () => {
  const ctx = { keyId: "k1" } as Parameters<typeof idempotencyKey>[0];
  it("namespaces the header per key", () => {
    expect(idempotencyKey(ctx, req({ "idempotency-key": "abc" }))).toBe("api:k1:abc");
    expect(idempotencyKey(ctx, req())).toBeNull();
  });
  it("rejects an absurdly long key", () => {
    expect(() => idempotencyKey(ctx, req({ "idempotency-key": "x".repeat(201) }))).toThrow(/200 characters/);
  });
});
