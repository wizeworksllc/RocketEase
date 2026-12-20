import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { canConnect, connectableProviders, getAdapter, isProviderKey, providers, providerVisible } from "./providers";
import { ga4AuthorizeUrl } from "./tracking/ga4";

vi.mock("@/db", () => ({ db: {} }));
vi.mock("./notifications/health", () => ({ notifyChannelHealth: vi.fn() }));

describe("Meta connection approval", () => {
  beforeEach(() => {
    vi.stubGlobal("__misProviders", undefined);
    for (const key of ["META", "THREADS"]) {
      vi.stubEnv(key + "_APP_ID", "fixture");
      vi.stubEnv(key + "_APP_SECRET", "fixture");
      vi.stubEnv(key + "_APPROVED_SCOPES", "");
    }
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it("keeps existing adapters active but blocks new connections during review", () => {
    for (const key of ["meta", "threads"]) {
      expect(getAdapter(key).key).toBe(key);
      expect(canConnect(key)).toBe(false);
      expect(connectableProviders().some(p => p.key === key)).toBe(false);
    }
  });
  it("offers only networks with a configured approval", () => {
    vi.stubEnv("META_APPROVED_SCOPES", "pages_show_list, pages_messaging");
    expect(canConnect("meta")).toBe(true);
    expect(canConnect("threads")).toBe(false);
    expect(getAdapter("meta").networks).toEqual(["facebook"]);
    expect(getAdapter("meta").defaultScopes).toEqual(["pages_show_list", "pages_messaging"]);
  });
});

describe("Google Business Profile availability", () => {
  beforeEach(() => {
    vi.stubGlobal("__misProviders", undefined);
    for (const key of ["GOOGLE_BUSINESS", "YOUTUBE", "GA4"]) {
      vi.stubEnv(key + "_CLIENT_ID", "shared-id");
      vi.stubEnv(key + "_CLIENT_SECRET", "shared-secret");
    }
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it.each([undefined, "0", "true"])("keeps Business Profile off with flag %s", (flag) => {
    vi.stubEnv("PROVIDERS_ENABLE_GOOGLE_BUSINESS", flag);
    expect(isProviderKey("google_business")).toBe(false);
    expect(() => getAdapter("google_business")).toThrow(/not enabled/);
    expect([{ provider: "google_business" }, { provider: "youtube" }].filter(providerVisible)).toEqual([{ provider: "youtube" }]);
    expect(providers().has("youtube")).toBe(true);
  });

  it("keeps the review scope sets separate on a shared Google client", async () => {
    vi.stubEnv("PROVIDERS_ENABLE_GOOGLE_BUSINESS", "0");
    const redirectUri = "https://example.com/callback";
    const yt = await getAdapter("youtube").authorizationUrl({ state: "test", redirectUri });
    const scopes = (url: string) => new URL(url).searchParams.get("scope")?.split(" ").map((s) => s.split("/").pop()).sort();
    expect(scopes(yt)).toEqual(["youtube.force-ssl", "youtube.readonly", "youtube.upload", "yt-analytics.readonly"]);
    const ga4 = ga4AuthorizeUrl("shared-id", redirectUri, "test");
    expect(scopes(ga4)).toEqual(["analytics.readonly"]);
    for (const url of [yt, ga4]) {
      const params = new URL(url).searchParams;
      expect(params.get("include_granted_scopes")).toBe("false");
      expect(params.get("prompt")).toBe("consent");
      expect(params.get("access_type")).toBe("offline");
    }
  });

  it.each(["CLIENT_ID", "CLIENT_SECRET"])("requires a nonblank %s", (key) => {
    vi.stubEnv("PROVIDERS_ENABLE_GOOGLE_BUSINESS", "1");
    vi.stubEnv("GOOGLE_BUSINESS_" + key, "  ");
    expect(isProviderKey("google_business")).toBe(false);
  });

  it("retains the adapter when explicitly enabled with credentials", () => {
    vi.stubEnv("PROVIDERS_ENABLE_GOOGLE_BUSINESS", "1");
    expect(getAdapter("google_business").key).toBe("google_business");
    expect(providerVisible({ provider: "google_business" })).toBe(true);
    expect(isProviderKey("youtube")).toBe(true);
  });
});
