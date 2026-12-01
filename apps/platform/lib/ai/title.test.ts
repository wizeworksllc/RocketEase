import { describe, expect, it, vi } from "vitest";
import { EMPTY_BRAND_VOICE } from "./brand-voice";
import { parseTitle, suggestTitleWith, titlePrompt } from "./title";

const ctx = { at: new Date("2026-12-03T12:00:00Z") };
const base = { text: "Our winter menu is here.\nSoups, stews and bread.", voice: EMPTY_BRAND_VOICE, ctx };

describe("titlePrompt", () => {
  it("asks for one short title from the post and names the current one to avoid", () => {
    const p = titlePrompt({ ...base, current: "Our winter menu is here." });
    expect(p.user).toContain("at most 60 characters");
    expect(p.user).toContain("Our winter menu is here.");
    expect(p.user).toContain("differ from the current title");
    expect(p.system).toContain("YouTube uses it as the video title");
  });
});

describe("parseTitle", () => {
  it("strips labels, quotes and a full stop", () => {
    expect(parseTitle('Title: "Winter menu, now serving".')).toBe("Winter menu, now serving");
    expect(parseTitle("\n\n  Soups are back  \nignored")).toBe("Soups are back");
    expect(parseTitle("   ")).toBeNull();
  });

  it("cuts a long answer to 60 characters", () => {
    expect(parseTitle("word ".repeat(30))!.length).toBeLessThanOrEqual(61);
  });
});

describe("suggestTitleWith", () => {
  it("falls back to the first line when there is no model", async () => {
    expect(await suggestTitleWith(base, null)).toEqual({ title: "Our winter menu is here.", source: "derived" });
  });

  it("names an empty post by kind and day without calling the model", async () => {
    const gen = vi.fn();
    expect(await suggestTitleWith({ ...base, text: "", ctx: { ...ctx, kind: "Video" } }, gen)).toEqual({ title: "Video · 3 Dec", source: "derived" });
    expect(gen).not.toHaveBeenCalled();
  });

  it("falls back, with the reason, when the model fails", async () => {
    const r = await suggestTitleWith(base, async () => ({ error: "AI drafting is unavailable right now." }));
    expect(r).toEqual({ title: "Our winter menu is here.", source: "derived", note: "AI drafting is unavailable right now." });
  });

  it("uses the model's title, and refuses one that repeats the current title", async () => {
    expect(await suggestTitleWith(base, async () => ({ text: "Winter menu: soups, stews, bread" }))).toEqual({ title: "Winter menu: soups, stews, bread", source: "ai" });
    const same = await suggestTitleWith({ ...base, current: "Same" }, async () => ({ text: "Same" }));
    expect(same.source).toBe("derived");
  });
});
