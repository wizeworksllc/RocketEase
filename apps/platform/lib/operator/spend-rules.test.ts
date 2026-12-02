import { describe, expect, it } from "vitest";
import { kindGroup, monthOf, monthRange, percentOf, summarizeSpend, vendorOf, type SpendRow } from "./spend-rules";

const row = (organizationId: string, adapter: string, jobs: number, costUsd: number): SpendRow => ({ organizationId, name: organizationId.toUpperCase(), adapter, jobs, costUsd });

describe("monthRange", () => {
  it("covers one UTC month", () => {
    expect(monthRange("2026-12")).toEqual({ start: new Date("2026-12-01T00:00:00Z"), end: new Date("2027-01-01T00:00:00Z") });
  });
  it.each(["2026-13", "2026-1", "december", ""])("refuses %s", (m) => expect(monthRange(m)).toBeNull());
  it("names the month of a date in UTC", () => expect(monthOf(new Date("2026-12-31T23:59:00Z"))).toBe("2026-12"));
});

describe("groupings", () => {
  it("names jobs the way a person would", () => {
    expect(kindGroup("scene_still").label).toBe("Pictures");
    expect(kindGroup("performance").label).toBe("Video");
    expect(kindGroup("voiceover").label).toBe("Voice");
    expect(kindGroup("something_new").label).toBe("Other");
  });
  it("folds every Azure adapter into one vendor", () => {
    expect(vendorOf("azure-sora")).toBe(vendorOf("azure-openai"));
    expect(vendorOf("unknown-vendor")).toBe("unknown-vendor");
  });
  it("has no percent without a ceiling", () => {
    expect(percentOf(5, null)).toBeNull();
    expect(percentOf(4.12, 25)).toBe(16);
  });
});

describe("summarizeSpend", () => {
  const rows = [row("a", "fal", 3, 2.5), row("a", "azure-openai", 2, 1.62), row("b", "fal", 5, 20.5)];

  it("adds up the month", () => {
    const s = summarizeSpend(rows, 25);
    expect(s.vendorCostUsd).toBeCloseTo(24.62);
    expect(s.jobs).toBe(10);
  });
  it("sorts organizations by cost and counts those near the limit", () => {
    const s = summarizeSpend(rows, 25);
    expect(s.byOrganization.map((o) => o.organizationId)).toEqual(["b", "a"]);
    expect(s.byOrganization[0]).toMatchObject({ jobs: 5, percent: 82 });
    expect(s.nearLimit).toBe(1);
    expect(s.highest).toEqual({ organizationId: "b", name: "B", percent: 82 });
  });
  it("groups by vendor", () => {
    const s = summarizeSpend(rows, 25);
    expect(s.byVendor[0]).toMatchObject({ label: "fal", jobs: 8, vendorCostUsd: 23 });
  });
  it("is empty, not zero-filled, with nothing spent", () => {
    expect(summarizeSpend([], 25)).toMatchObject({ vendorCostUsd: 0, jobs: 0, nearLimit: 0, highest: null, byOrganization: [] });
  });
});
