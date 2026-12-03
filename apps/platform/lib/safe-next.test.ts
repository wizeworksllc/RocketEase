import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";

describe("safeNext", () => {
  it("keeps a path on this site, query included", () => {
    expect(safeNext("/app/w1/approvals?request=r1")).toBe("/app/w1/approvals?request=r1");
  });
  it("refuses other sites and falls back", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "", null]) expect(safeNext(bad)).toBe("/");
  });
});
