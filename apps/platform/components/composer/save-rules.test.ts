import { describe, expect, test } from "vitest";
import { saveOnChange, saveOnOpen } from "./save-rules";

const item = { saved: false, title: "Post · 1 Dec", channelIds: [] as string[] };
const blank = { title: "Post · 1 Dec", sharedText: "", sharedAssetIds: [] as string[], link: "", channelIds: ["c1", "c2"] };

describe("when a new post is saved", () => {
  test("opening it, or a panel filling in channels and settings, saves nothing", () => {
    expect(saveOnOpen(blank, item)).toBe(false);
    expect(saveOnChange(blank, item, false)).toBe(false);
    expect(saveOnChange({ ...blank, sharedText: "   " }, item, false)).toBe(false);
  });

  test("text, media, a link or a typed title saves it", () => {
    expect(saveOnChange({ ...blank, sharedText: "Hello" }, item, false)).toBe(true);
    expect(saveOnChange({ ...blank, sharedAssetIds: ["a1"] }, item, false)).toBe(true);
    expect(saveOnChange({ ...blank, link: "https://example.com" }, item, false)).toBe(true);
    expect(saveOnChange({ ...blank, title: "Launch week" }, item, false)).toBe(true);
    expect(saveOnOpen({ ...blank, sharedText: "From Make with AI" }, item)).toBe(true);
  });

  test("a saved post saves every change, and stores default channels on open", () => {
    expect(saveOnChange(blank, item, true)).toBe(true);
    expect(saveOnOpen(blank, { ...item, saved: true })).toBe(true);
    expect(saveOnOpen(blank, { ...item, saved: true, channelIds: ["c1"] })).toBe(false);
  });
});
