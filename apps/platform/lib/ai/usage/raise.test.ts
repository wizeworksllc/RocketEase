import { describe, expect, test } from "vitest";
import { raisedAiSettings, readAiLimits } from "./budget";

const DEC = "2026-12";
const JAN = "2027-01";

describe("raising the monthly AI limit", () => {
  test("this month only: the extra counts in its month and nowhere else", () => {
    const ai = raisedAiSettings({}, { add: 300, keep: false, month: DEC });
    expect(readAiLimits({ ai }, DEC).capCredits).toBe(900);
    expect(readAiLimits({ ai }, JAN).capCredits).toBe(600);
    expect(readAiLimits({ ai }).capCredits).toBe(600);
  });

  test("a second raise in the same month adds to the first", () => {
    const once = raisedAiSettings({}, { add: 300, keep: false, month: DEC });
    const twice = raisedAiSettings({ ai: once }, { add: 1000, keep: false, month: DEC });
    expect(readAiLimits({ ai: twice }, DEC).capCredits).toBe(1900);
  });

  test("last month's extra is replaced, not added to", () => {
    const nov = raisedAiSettings({}, { add: 500, keep: false, month: "2026-11" });
    const dec = raisedAiSettings({ ai: nov }, { add: 300, keep: false, month: DEC });
    expect(readAiLimits({ ai: dec }, DEC).capCredits).toBe(900);
  });

  test("every month: the normal cap moves to the new limit and the extra is folded in", () => {
    const extra = raisedAiSettings({}, { add: 300, keep: false, month: DEC });
    const kept = JSON.parse(JSON.stringify(raisedAiSettings({ ai: extra }, { add: 100, keep: true, month: DEC })));
    expect(kept).toEqual({ capCredits: 1000 });
    expect(readAiLimits({ ai: kept }, JAN).capCredits).toBe(1000);
  });

  test("other AI settings are kept", () => {
    const ai = raisedAiSettings({ ai: { allowanceCredits: 500, capCredits: 800 } }, { add: 200, keep: true, month: DEC });
    expect(ai).toMatchObject({ allowanceCredits: 500, capCredits: 1000 });
  });
});

describe("recognising the cap refusal", async () => {
  const { aiCapMessage } = await import("./budget");
  const { isAiCapError } = await import("./cap-message");
  test("the browser knows the server's refusal, and nothing else", () => {
    expect(isAiCapError(aiCapMessage(new Date("2027-01-01T08:00:00Z"), "America/Los_Angeles"))).toBe(true);
    expect(isAiCapError("The model didn't return anything usable. Try again.")).toBe(false);
    expect(isAiCapError(undefined)).toBe(false);
  });
});
