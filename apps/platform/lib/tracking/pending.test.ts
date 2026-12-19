import { describe, expect, it } from "vitest";
import { AUTHORIZATION_TTL_MS, pendingAuthorization } from "./pending";

const now = Date.UTC(2026, 11, 19, 12);
const config = { propertyId: "401234567", oauthNonce: "private", oauthExpiresAt: new Date(now + 600_000).toISOString() };
const source = { status: "connecting", kind: "ga4", updatedAt: new Date(now), config } as const;

describe("tracking authorization", () => {
  it("exposes only the deadline and the retry field while waiting", () => {
    expect(pendingAuthorization(source, now)).toEqual({ expiresAt: now + 600_000, expired: false, value: config.propertyId });
  });
  it("expires at the provider deadline", () => {
    expect(pendingAuthorization(source, now + AUTHORIZATION_TTL_MS)?.expired).toBe(true);
  });
  it("allows the callback to finish after consuming the state without waiting forever", () => {
    const consumed = { ...source, config: { propertyId: config.propertyId } };
    expect(pendingAuthorization(consumed, now + 1)?.expired).toBe(false);
    expect(pendingAuthorization(consumed, now + 610_000)?.expired).toBe(true);
  });
  it("allows a fresh attempt on a malformed deadline", () => {
    expect(pendingAuthorization({ ...source, config: { oauthExpiresAt: "invalid" } }, now)?.expired).toBe(true);
  });
  it("uses only the Shopify domain for Shopify retries", () => {
    expect(pendingAuthorization({ ...source, kind: "shopify", config: { ...config, shopDomain: "demo.myshopify.com" } }, now)?.value).toBe("demo.myshopify.com");
  });
  it("leaves webhooks and completed or disconnected sources alone", () => {
    expect(pendingAuthorization({ ...source, kind: "webhook" }, now)).toBeNull();
    for (const status of ["healthy", "disconnected", "action_required"] as const) {
      expect(pendingAuthorization({ ...source, status }, now)).toBeNull();
    }
  });
});
