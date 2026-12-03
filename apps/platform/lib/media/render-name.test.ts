import { describe, expect, it } from "vitest";
import { renderFileName } from "./render-name";

describe("renderFileName", () => {
  it("uses the title and the shape, not internal keys", () => {
    const n = renderFileName("New to yoga? Start the year somewhere calm.", "meta_reels_9x16", "base", ".mp4");
    expect(n).toBe("new-to-yoga-start-the-year-somewhere-calm-9x16.mp4");
    expect(n).not.toContain("meta_reels");
  });
  it("falls back when there is no title, and names a variant", () => {
    expect(renderFileName("", "meta_reels_9x16", "v2 price", ".png")).toBe("made-9x16-v2-price.png");
  });
});
