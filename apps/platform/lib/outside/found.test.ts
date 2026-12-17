import { describe, expect, it } from "vitest";
import { foundInfo, madeInLabel, withoutFound } from "./found";

describe("found post settings", () => {
  it("reads what the import stored, and nothing from a normal variant", () => {
    expect(foundInfo({ outside: { foundAt: "2026-12-16T22:00:00Z", coverKey: "k.jpg", durationSeconds: 12 } })).toEqual({ foundAt: "2026-12-16T22:00:00Z", coverKey: "k.jpg", durationSeconds: 12, width: null, height: null });
    expect(foundInfo({ cover: { frameId: "f" } })).toBeNull();
  });

  it("drops the found part when a post is reused", () => {
    expect(withoutFound({ outside: { foundAt: "x" }, privacy: "PUBLIC" })).toEqual({ privacy: "PUBLIC" });
  });

  it("names the network's own app", () => expect(madeInLabel("TikTok")).toBe("Made in the TikTok app"));
});
