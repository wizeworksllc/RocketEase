import { describe, expect, it } from "vitest";
import { creditModeFor, maxOverCost, money } from "./credit-offer-view";

describe("raising the limit: which kind of raise", () => {
  it("no Stripe in this deployment charges nothing", () => {
    expect(creditModeFor("unconfigured", true)).toBe("free");
  });

  it("a self-hosted licence charges nothing here", () => {
    expect(creditModeFor("licensed", true)).toBe("free");
  });

  it("a live plan (trial and grace included) bills the extra", () => {
    expect(creditModeFor("active", true)).toBe("billed");
    expect(creditModeFor("trialing", true)).toBe("billed");
    expect(creditModeFor("past_due", true)).toBe("billed");
  });

  it("Stripe with no live plan needs a plan first", () => {
    expect(creditModeFor("none", false)).toBe("needs_plan");
    expect(creditModeFor("canceled", false)).toBe("needs_plan");
    expect(creditModeFor("past_due", false)).toBe("needs_plan");
  });
});

describe("what the month can cost", () => {
  it("is every credit above the included ones, at the plan's price", () => {
    expect(maxOverCost(900, 200, { perCredit: 0.05, currency: "usd" })).toBe(35);
  });

  it("is unknown, never zero, without a price", () => {
    expect(maxOverCost(900, 200, null)).toBeNull();
  });

  it("reads as money in the plan's currency", () => {
    expect(money(35, "usd")).toBe("$35.00");
    expect(money(0.05, "usd")).toBe("$0.05");
  });
});
