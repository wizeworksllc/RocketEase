import { describe, expect, it } from "vitest";
import { LEGACY_DEFAULT_TITLE, TITLE_REQUIRED, deriveTitle, fallbackTitle, isAutoTitle, nextTitle, titleKind, titleProblem } from "./content-title";

const dec3 = new Date("2026-12-03T12:00:00Z");

describe("deriveTitle", () => {
  it("names a draft after its first line", () => {
    expect(deriveTitle("Filing was never what made a note worth keeping.")).toBe(
      "Filing was never what made a note worth keeping.",
    );
  });

  it("uses only the first non-empty line", () => {
    expect(deriveTitle("\n\n  Where the thought lands.  \nSecond line here.")).toBe("Where the thought lands.");
  });

  it("collapses runs of whitespace", () => {
    expect(deriveTitle("Don't   organize\tit.")).toBe("Don't organize it.");
  });

  it("names an empty post by its kind and day, never 'Untitled post'", () => {
    expect(deriveTitle("", { at: dec3 })).toBe("Post · 3 Dec");
    expect(deriveTitle("   \n  \n ", { kind: "Video", at: dec3 })).toBe("Video · 3 Dec");
    expect(deriveTitle("")).not.toBe(LEGACY_DEFAULT_TITLE);
  });

  it("truncates a long line on a word boundary", () => {
    const title = deriveTitle(
      "You are sitting at the lake and an idea arrives and you have about four seconds before it goes",
    );
    expect(title.endsWith("…")).toBe(true);
    expect(title.length).toBeLessThanOrEqual(61);
    expect(title).not.toMatch(/\s…$/);
    expect(title.slice(0, -1).split(" ").pop()).not.toBe("");
  });

  it("hard-cuts a single long word rather than returning nothing", () => {
    const title = deriveTitle("x".repeat(120));
    expect(title).toBe(`${"x".repeat(60)}…`);
  });
});

describe("fallbackTitle", () => {
  it("dates the post in the workspace's own timezone", () => {
    const lateUtc = new Date("2026-12-03T23:30:00Z");
    expect(fallbackTitle({ at: lateUtc, timeZone: "UTC" })).toBe("Post · 3 Dec");
    expect(fallbackTitle({ at: lateUtc, timeZone: "Asia/Tokyo" })).toBe("Post · 4 Dec");
  });

  it("writes September the way Postgres's backfill does", () => {
    expect(fallbackTitle({ at: new Date("2026-09-14T12:00:00Z") })).toBe("Post · 14 Sep");
  });

  it("survives an unknown timezone", () => {
    expect(fallbackTitle({ at: dec3, timeZone: "Not/AZone" })).toBe("Post · 3 Dec");
  });
});

describe("titleKind", () => {
  it("names the post after its media", () => {
    expect(titleKind([])).toBe("Post");
    expect(titleKind(["image"])).toBe("Photo");
    expect(titleKind(["image", "image"])).toBe("Carousel");
    expect(titleKind(["image", "video"])).toBe("Video");
  });
});

describe("isAutoTitle", () => {
  it("treats the legacy default and the new fallback as ours to replace", () => {
    expect(isAutoTitle(LEGACY_DEFAULT_TITLE, "anything")).toBe(true);
    expect(isAutoTitle("Post · 3 Dec", "Now there is text.")).toBe(true);
    expect(isAutoTitle("Video · 28 Feb", "")).toBe(true);
  });

  it("recognises a title it derived from the previous text", () => {
    const text = "Capture now. Use later.";
    expect(isAutoTitle(deriveTitle(text), text)).toBe(true);
  });

  it("leaves a title a person chose alone", () => {
    expect(isAutoTitle("Q3 launch announcement", "Capture now. Use later.")).toBe(false);
    expect(isAutoTitle("Post · launch day", "")).toBe(false);
  });
});

describe("nextTitle", () => {
  const base = { stored: "Old first line", storedText: "Old first line", text: "New first line", ctx: { at: dec3 } };

  it("refuses an empty title", () => {
    expect(nextTitle({ ...base, sent: "   " })).toEqual({ error: TITLE_REQUIRED });
    expect(titleProblem("")).toBe(TITLE_REQUIRED);
    expect(titleProblem("Launch")).toBeNull();
  });

  it("keeps an auto title tracking the text", () => {
    expect(nextTitle({ ...base, sent: "Old first line" })).toEqual({ title: "New first line" });
    expect(nextTitle({ ...base, sent: undefined })).toEqual({ title: "New first line" });
    expect(nextTitle({ ...base, stored: "Post · 3 Dec", storedText: "", sent: "Post · 3 Dec" })).toEqual({ title: "New first line" });
  });

  it("never changes a title a person typed", () => {
    expect(nextTitle({ ...base, stored: "Q3 launch", sent: "Q3 launch" })).toEqual({ title: "Q3 launch" });
    expect(nextTitle({ ...base, stored: "Q3 launch", sent: undefined })).toEqual({ title: "Q3 launch" });
    expect(nextTitle({ ...base, sent: "  Spring menu  " })).toEqual({ title: "Spring menu" });
  });
});
