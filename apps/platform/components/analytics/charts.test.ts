import { describe, expect, it } from "vitest";
import { axisTicks, niceMax, short } from "./charts";

describe("axisTicks", () => {
  it("never prints the same label twice", () => {
    for (const top of [1, 2, 3, 7, 12, 40, 99, 240, 1800]) {
      for (const steps of [2, 5]) {
        const labels = axisTicks(niceMax(top), steps).map(short);
        expect(new Set(labels).size, `${top}/${steps}: ${labels}`).toBe(labels.length);
      }
    }
  });

  it("steps a tiny axis in whole numbers", () => {
    expect(axisTicks(1)).toEqual([0, 1]);
    expect(axisTicks(2)).toEqual([0, 1, 2]);
    expect(axisTicks(5, 2)).toEqual([0, 2, 4]);
    expect(axisTicks(10)).toEqual([0, 2, 4, 6, 8, 10]);
  });
});
