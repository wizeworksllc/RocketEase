import { describe, expect, it } from "vitest";
import { readBrandKit } from "@/lib/brand/read";
import { specFor } from "@/lib/media/canvas/specs";
import { CAPTION_POSITIONS, DEFAULT_CAPTION_LOOK, type CaptionLook } from "@/lib/media/plan/types";
import { CAPTION_SIZE_FRACTION, charsPerLine, DEFAULT_HIGHLIGHT, styleForPlacement, toAss } from "./ass";
import { brandCaptionStyle, highlightFor } from "./brand-style";
import { buildCues, type Cue } from "./cues";
import { brandCaptionLook, CAPTION_LABELS, readCaptionLook } from "./look";

const reels = specFor("meta_reels_9x16");
const look = (over: Partial<CaptionLook>): CaptionLook => ({ ...DEFAULT_CAPTION_LOOK, ...over });

/** The Style line's fields, by the Format line's names. */
function styleFields(ass: string) {
  const f = /^Style: (.*)$/m.exec(ass)![1].split(",");
  return { size: Number(f[2]), outline: f[5], bold: f[7], border: f[15], align: Number(f[18]), left: Number(f[19]), right: Number(f[20]), v: Number(f[21]) };
}
const render = (cues: Cue[], l: CaptionLook) => toAss({ cues, style: styleForPlacement(reels, {}, l), width: reels.width, height: reels.height });
const dialogues = (ass: string) => ass.split("\n").filter((l) => l.startsWith("Dialogue:"));
const CUE: Cue[] = [{ startMs: 0, endMs: 1500, lines: ["Hello", "there"] }];

describe("readCaptionLook", () => {
  it("reads anything unknown as the default look", () => {
    for (const v of [undefined, null, "bold", 3, []]) expect(readCaptionLook(v)).toEqual(DEFAULT_CAPTION_LOOK);
  });

  it("keeps the valid fields and replaces only the bad one", () => {
    expect(readCaptionLook({ style: "clean", position: "sideways", size: "large" })).toEqual({ style: "clean", position: "bottom", size: "large" });
  });

  it("reads the workspace default from settings.captionLook", () => {
    expect(brandCaptionLook({ captionLook: { style: "word", position: "top", size: "small" } })).toEqual({ style: "word", position: "top", size: "small" });
    expect(brandCaptionLook(null)).toEqual(DEFAULT_CAPTION_LOOK);
  });

  it("labels every option", () => {
    expect(CAPTION_LABELS.styles).toEqual({ bold: "Bold", clean: "Clean", word: "Word by word" });
    expect(Object.values(CAPTION_LABELS.positions)).toEqual(["Top", "Middle", "Bottom"]);
    expect(Object.values(CAPTION_LABELS.sizes)).toEqual(["Small", "Medium", "Large"]);
  });
});

describe("caption position", () => {
  const inset = { top: Math.round(reels.height * reels.safeZone.top), middle: 0, bottom: Math.round(reels.height * reels.safeZone.bottom) };

  it.each(CAPTION_POSITIONS)("%s sits on the safe-zone inset, never inside the chrome", (position) => {
    const s = styleFields(render(CUE, look({ position })));
    expect(s.align).toBe({ top: 8, middle: 5, bottom: 2 }[position]);
    expect(s.v).toBe(inset[position]);
    expect(s.left).toBe(Math.round(reels.width * reels.safeZone.left));
    expect(s.right).toBe(Math.round(reels.width * reels.safeZone.right));
  });

  it("keeps an asymmetric safe zone's right margin, not the left one twice", () => {
    const tiktok = specFor("tiktok_infeed_9x16");
    const s = styleForPlacement(tiktok);
    expect(s.marginRightPx).toBe(Math.round(tiktok.width * tiktok.safeZone.right));
    expect(s.marginRightPx).not.toBe(s.marginLeftPx);
  });
});

describe("caption size and style", () => {
  it("scales the font: small 0.8x, medium 1x, large 1.25x", () => {
    const base = Math.min(reels.width, reels.height) * CAPTION_SIZE_FRACTION;
    expect(styleFields(render(CUE, look({ size: "small" }))).size).toBe(Math.round(base * 0.8));
    expect(styleFields(render(CUE, look({ size: "medium" }))).size).toBe(Math.round(base));
    expect(styleFields(render(CUE, look({ size: "large" }))).size).toBe(Math.round(base * 1.25));
  });

  it("medium bold captions are big enough to read on a phone: at least 7% of the width", () => {
    expect(styleForPlacement(reels).fontSizePx).toBeGreaterThanOrEqual(Math.round(reels.width * 0.07));
  });

  it("never lets a cue line run past the safe area: lines are cut to what fits", () => {
    const style = styleForPlacement(reels, {}, look({ style: "bold", size: "large" }));
    const max = charsPerLine(style, reels.width);
    expect(max).toBeGreaterThanOrEqual(10);
    expect(max * style.fontSizePx * 0.7).toBeLessThanOrEqual(reels.width - style.marginLeftPx - style.marginRightPx);
    const words = "so you can see exactly what broke in production and why it happened".split(" ").map((text, i) => ({ text, startMs: i * 300, endMs: i * 300 + 280 }));
    for (const cue of buildCues(words, { maxCharsPerLine: max })) for (const line of cue.lines) expect(line.length).toBeLessThanOrEqual(max);
  });

  it("bold is heavy, uppercase and outlined", () => {
    const ass = render(CUE, look({ style: "bold" }));
    expect(styleFields(ass)).toMatchObject({ bold: "-1", border: "1" });
    expect(dialogues(ass)[0]).toMatch(/,HELLO\\NTHERE$/);
  });

  it("clean keeps the words' own case on a translucent dark box", () => {
    const ass = render(CUE, look({ style: "clean" }));
    expect(styleFields(ass)).toMatchObject({ bold: "0", border: "3", outline: "&H60000000" });
    expect(dialogues(ass)[0]).toMatch(/,Hello\\Nthere$/);
  });
});

describe("word by word", () => {
  const words = [
    { text: "one", startMs: 0, endMs: 300 },
    { text: "two", startMs: 400, endMs: 700 },
    { text: "three", startMs: 800, endMs: 1100 },
  ];

  it("emits one event per word, each lit until the next word starts", () => {
    const ass = render(buildCues(words), look({ style: "word" }));
    const lit = `{\\c${"&H00D4FF&"}}`;
    expect(dialogues(ass)).toEqual([
      `Dialogue: 0,0:00:00.00,0:00:00.40,Default,,0,0,0,,${lit}ONE{\\r} TWO THREE`,
      `Dialogue: 0,0:00:00.40,0:00:00.80,Default,,0,0,0,,ONE ${lit}TWO{\\r} THREE`,
      `Dialogue: 0,0:00:00.80,0:00:01.10,Default,,0,0,0,,ONE TWO ${lit}THREE{\\r}`,
    ]);
  });

  it("keeps the cue's line breaks while highlighting", () => {
    const cues = buildCues(words, { maxCharsPerLine: 8 });
    expect(cues[0].lines).toEqual(["one two", "three"]);
    expect(dialogues(render(cues, look({ style: "word" })))[2]).toContain("ONE TWO\\N{\\c&H00D4FF&}THREE{\\r}");
  });

  it("falls back to whole cues when a cue carries no word timings (an uploaded SRT)", () => {
    expect(dialogues(render(CUE, look({ style: "word" })))).toHaveLength(1);
  });

  it("uses the kit's accent when it stands out, and the default otherwise", () => {
    const base = readBrandKit({});
    const kit = { ...base, visual: { ...base.visual, palette: [{ name: "Pop", hex: "#ff3366", role: "accent" as const, note: "" }] } };
    expect(highlightFor(kit, "#0a0a0a")).toBe("#ff3366");
    expect(highlightFor(base, "#0a0a0a")).toBe(DEFAULT_HIGHLIGHT);
    expect(brandCaptionStyle(reels, base, look({ style: "bold" })).highlightHex).toBeNull();
  });
});
