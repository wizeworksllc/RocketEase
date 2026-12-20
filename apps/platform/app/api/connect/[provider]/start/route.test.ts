import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createOAuthState } from "@/lib/connections";
import { GET } from "./route";

vi.mock("@/lib/session", () => ({ requireCapability: async () => ({ session: { user: { id: "test" } }, workspace: { organizationId: "org" } }) }));
vi.mock("@/lib/audit", () => ({ audit: vi.fn() }));
vi.mock("@/db", () => ({ db: {} }));
vi.mock("@/lib/notifications/health", () => ({ notifyChannelHealth: vi.fn() }));
vi.mock("@/lib/connections", () => ({
  createOAuthState: vi.fn(async () => "state"),
  codeChallengeFor: () => "challenge",
  callbackUrl: () => "https://example.test/callback",
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("__misProviders", undefined);
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://example.test");
  for (const key of ["META", "THREADS"]) {
    vi.stubEnv(key + "_APP_ID", "fixture");
    vi.stubEnv(key + "_APP_SECRET", "fixture");
    vi.stubEnv(key + "_APPROVED_SCOPES", "");
  }
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

async function start(provider: string, reconnect: boolean) {
  const url = new URL("https://example.test/api/connect/" + provider + "/start?workspaceId=w&scope=ads_read&scopes=instagram_manage_messages");
  if (reconnect) url.searchParams.set("reconnect", "existing");
  const response = await GET(new NextRequest(url), { params: Promise.resolve({ provider }) });
  return new URL(response.headers.get("location")!);
}

it.each(["meta", "threads"])("stops %s before saving state or redirecting to the network while pending", async provider => {
  for (const reconnect of [false, true]) {
    const location = await start(provider, reconnect);
    expect(location.hostname).toBe("example.test");
    expect(location.searchParams.get("error")).toBe("awaiting_approval");
  }
  expect(createOAuthState).not.toHaveBeenCalled();
});

it("uses only approved scopes on first connection and reconnection", async () => {
  vi.stubEnv("META_APPROVED_SCOPES", "pages_show_list,instagram_basic");
  vi.stubEnv("THREADS_APPROVED_SCOPES", "threads_basic");
  for (const reconnect of [false, true]) {
    expect((await start("meta", reconnect)).searchParams.get("scope")).toBe("pages_show_list,instagram_basic");
    expect((await start("threads", reconnect)).searchParams.get("scope")).toBe("threads_basic");
  }
});
