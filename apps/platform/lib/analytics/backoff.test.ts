import { describe, expect, it } from "vitest";
import { BACKOFF_CEILING_SECONDS, isBackingOff, rateLimitRetryAt } from "./backoff";

const now = new Date("2026-12-08T13:00:00Z");
const waitOf = (d: Date) => (d.getTime() - now.getTime()) / 1000;

describe("rateLimitRetryAt", () => {
  it("doubles the wait with each failure in a row", () => {
    expect([1, 2, 3, 4].map((n) => waitOf(rateLimitRetryAt(n, undefined, now)))).toEqual([300, 600, 1200, 2400]);
  });

  it("never parks a channel past the ceiling", () => {
    expect(waitOf(rateLimitRetryAt(40, undefined, now))).toBe(BACKOFF_CEILING_SECONDS);
    expect(waitOf(rateLimitRetryAt(1, 999_999, now))).toBe(BACKOFF_CEILING_SECONDS);
  });

  it("waits as long as the network asks when that is longer", () => {
    expect(waitOf(rateLimitRetryAt(1, 3600, now))).toBe(3600);
  });

  it("treats a first call with no count as the first failure", () => {
    expect(waitOf(rateLimitRetryAt(0, undefined, now))).toBe(300);
  });
});

describe("isBackingOff", () => {
  it("is true only before the retry time", () => {
    expect(isBackingOff(new Date(now.getTime() + 1), now)).toBe(true);
    expect(isBackingOff(now, now)).toBe(false);
    expect(isBackingOff(null, now)).toBe(false);
  });
});
