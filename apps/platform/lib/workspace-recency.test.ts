import { describe, expect, it } from "vitest";
import { needsOpenedStamp } from "./workspace-recency";

const now = Date.UTC(2026, 11, 20, 12);
const opened = (secondsAgo: number | null) => ({ lastOpenedAt: secondsAgo === null ? null : new Date(now - secondsAgo * 1000) });

describe("needsOpenedStamp", () => {
  it("stamps a first visit and an old one", () => {
    for (const w of [opened(null), opened(60), opened(3600)]) expect(needsOpenedStamp(w, [w], now)).toBe(true);
  });

  it("skips a repeat visit inside a minute", () => {
    const w = opened(10);
    expect(needsOpenedStamp(w, [w, opened(500), opened(null)], now)).toBe(false);
  });

  it("stamps at once when another workspace was opened since", () => {
    const w = opened(40);
    expect(needsOpenedStamp(w, [w, opened(20)], now)).toBe(true);
  });
});
