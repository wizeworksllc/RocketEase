import { describe, expect, it } from "vitest";
import { raiseChoices, shortBy } from "./raise-numbers";

describe("raise choices", () => {
  it("picks the smallest round raise that lets the video through", () => {
    // 551 used of 600, the video needs 276: 227 short, so +300.
    expect(shortBy(551, 600, 276)).toBe(227);
    const [small, big] = raiseChoices(551, 600, 276);
    expect(small).toEqual({ add: 300, title: "+300 credits", note: "Enough for this one" });
    expect(big.add).toBe(1000);
    expect(big.note).toBe("Enough for this one and about 2 more like it");
  });

  it("offers fixed steps when no job is waiting", () => {
    expect(raiseChoices(100, 600, null).map((c) => c.add)).toEqual([300, 1000]);
  });

  it("a large shortfall rounds up, and the bigger choice stays bigger", () => {
    const [small, big] = raiseChoices(590, 600, 1240);
    expect(small.add).toBe(1300);
    expect(big.add).toBe(4000);
  });
});
