/*
 * ASS subtitles — what actually gets burned into the pixels.
 *
 * Social video autoplays muted and almost no network accepts a sidecar over its
 * API, so burned-in captions are the default rather than the fallback. ffmpeg's
 * `subtitles=` filter renders these through libass, which is in the media
 * worker image (verified: --enable-libass --enable-libfontconfig).
 *
 * The reason this file exists rather than a drawtext filtergraph: ASS carries
 * its own style block, so ONE filter renders every cue, and the margins are
 * numbers. Those numbers come from the placement's safe zone — so captions sit
 * clear of the Reels UI **by construction**, at every position a person picks.
 */
import type { CanvasSpec } from "@/lib/media/canvas/specs";
import { DEFAULT_CAPTION_LOOK, type CaptionLook, type CaptionPosition, type CaptionStyleKey } from "@/lib/media/plan/types";
import { assOverrideColour, wordEvents, type TimedText } from "./ass-words";
import type { Cue } from "./cues";
import { CAPTION_ALIGNMENT, CAPTION_SIZE_SCALE } from "./look";

/** ASS colours are &HAABBGGRR — BGR order, and alpha is INVERTED (00 = opaque). */
export function assColour(hex: string, alpha = 0): string {
  const v = hex.replace("#", "");
  const full = v.length === 3 ? [...v].map((c) => c + c).join("") : v;
  const [r, g, b] = [full.slice(0, 2), full.slice(2, 4), full.slice(4, 6)];
  return `&H${Math.max(0, Math.min(255, alpha)).toString(16).padStart(2, "0").toUpperCase()}${b}${g}${r}`.toUpperCase();
}

export type CaptionStyle = {
  fontFamily: string;
  /** Cap height in pixels at the video's own resolution. */
  fontSizePx: number;
  textHex: string;
  outlineHex: string;
  /** `outline` reads on any footage; `box` is a plate behind the words. */
  border: "outline" | "box";
  /** Outline width, or the box's padding when `border` is `box`. */
  outlinePx: number;
  /** The box fill; null uses the outline colour. */
  plateHex: string | null;
  /** ASS alpha of the box: 0 opaque, 255 invisible. */
  plateAlpha: number;
  /** ASS numpad: 8 top, 5 middle, 2 bottom — always centred. */
  alignment: 2 | 5 | 8;
  /** From the safe zone's inset on the chosen edge; 0 in the middle. */
  marginVerticalPx: number;
  marginLeftPx: number;
  marginRightPx: number;
  bold: boolean;
  uppercase: boolean;
  /** Word-by-word: the colour of the word being said. Null shows whole cues. */
  highlightHex: string | null;
};

/** The conventional caption highlight, for a kit with no usable accent. */
export const DEFAULT_HIGHLIGHT = "#ffd400";

type Traits = Pick<CaptionStyle, "border" | "outlinePx" | "plateHex" | "plateAlpha" | "bold" | "uppercase" | "highlightHex">;

function traitsFor(style: CaptionStyleKey, fontSizePx: number, short: number): Traits {
  const outline = Math.max(2, Math.round(short * 0.004));
  if (style === "clean") {
    // A translucent dark plate: readable on any footage without shouting.
    return { border: "box", outlinePx: Math.max(4, Math.round(fontSizePx * 0.3)), plateHex: "#000000", plateAlpha: 0x60, bold: false, uppercase: false, highlightHex: null };
  }
  const bold: Traits = { border: "outline", outlinePx: outline, plateHex: null, plateAlpha: 0x28, bold: true, uppercase: true, highlightHex: null };
  return style === "word" ? { ...bold, highlightHex: DEFAULT_HIGHLIGHT } : bold;
}

/** The vertical margin is the safe-zone inset on the edge the captions sit against. */
function placementMargins(spec: CanvasSpec, position: CaptionPosition) {
  const inset = { top: spec.safeZone.top, middle: 0, bottom: spec.safeZone.bottom }[position];
  return {
    alignment: CAPTION_ALIGNMENT[position],
    marginVerticalPx: Math.round(spec.height * inset),
    marginLeftPx: Math.round(spec.width * spec.safeZone.left),
    marginRightPx: Math.round(spec.width * spec.safeZone.right),
  };
}

/** Medium captions, as a fraction of the short edge: 78px on 1080. Short-form apps caption at about 7%. */
export const CAPTION_SIZE_FRACTION = 0.072;

/**
 * How many characters fit on one line. The ASS file never wraps by itself
 * (WrapStyle 2), so a cue line longer than this would run off the frame.
 * Average advance is ~0.6em for mixed case and ~0.7em for bold capitals.
 */
export function charsPerLine(style: CaptionStyle, width: number): number {
  const usable = width - style.marginLeftPx - style.marginRightPx;
  const advance = style.fontSizePx * (style.uppercase ? 0.7 : 0.6);
  return Math.max(10, Math.floor(usable / advance));
}

/** A style that respects the placement's safe zone, in the look a person chose. */
export function styleForPlacement(spec: CanvasSpec, over: Partial<CaptionStyle> = {}, look: CaptionLook = DEFAULT_CAPTION_LOOK): CaptionStyle {
  const short = Math.min(spec.width, spec.height);
  const fontSizePx = Math.round(short * CAPTION_SIZE_FRACTION * CAPTION_SIZE_SCALE[look.size]);
  return {
    fontFamily: "",
    fontSizePx,
    textHex: "#ffffff",
    outlineHex: "#000000",
    ...traitsFor(look.style, fontSizePx, short),
    ...placementMargins(spec, look.position),
    ...over,
  };
}

/** ASS is line-oriented: a literal comma or newline in a field corrupts the file. */
export const escapeAss = (s: string): string =>
  s.replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}").replace(/\n/g, "\\N");

function styleLine(s: CaptionStyle): string {
  const box = s.border === "box";
  // libass fills a BorderStyle 3 box from OutlineColour; BackColour matches for VSFilter.
  const edge = box ? assColour(s.plateHex ?? s.outlineHex, s.plateAlpha) : assColour(s.outlineHex);
  return [
    "Style: Default",
    s.fontFamily || "sans",
    s.fontSizePx,
    assColour(s.textHex),
    assColour(s.textHex),
    edge,
    box ? edge : assColour(s.outlineHex),
    s.bold ? -1 : 0,
    0, 0, 0,          // Italic, Underline, StrikeOut
    100, 100,         // ScaleX, ScaleY
    0, 0,             // Spacing, Angle
    box ? 3 : 1,
    s.outlinePx,
    0,                // Shadow — flat, so it renders identically every time
    s.alignment,
    s.marginLeftPx, s.marginRightPx, s.marginVerticalPx,
    1,                // Encoding
  ].join(",");
}

/** `H:MM:SS.cc` — ASS keeps CENTISECONDS, not milliseconds. */
export function assTime(ms: number): string {
  const t = Math.max(0, Math.round(ms));
  const h = Math.floor(t / 3_600_000);
  const m = Math.floor(t / 60_000) % 60;
  const s = Math.floor(t / 1000) % 60;
  const cs = Math.round((t % 1000) / 10);
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

export type AssInput = { cues: Cue[]; style: CaptionStyle; width: number; height: number };

/** One cue → its events: a single block, or one per word when highlighting. */
function cueEvents(cue: Cue, style: CaptionStyle): TimedText[] {
  const word = (t: string) => escapeAss(style.uppercase ? t.toUpperCase() : t);
  if (style.highlightHex) {
    const lit = assOverrideColour(style.highlightHex);
    const perWord = wordEvents(cue, { word, highlight: (t) => `{\\c${lit}}${word(t)}{\\r}` });
    if (perWord) return perWord;
  }
  return [{ startMs: cue.startMs, endMs: cue.endMs, text: word(cue.lines.join("\n")) }];
}

/**
 * PlayResX/PlayResY MUST match the video, or libass scales the margins and the
 * safe-zone guarantee quietly stops being true.
 */
export function toAss(input: AssInput): string {
  const events = input.cues
    .flatMap((c) => cueEvents(c, input.style))
    .map((e) => `Dialogue: 0,${assTime(e.startMs)},${assTime(e.endMs)},Default,,0,0,0,,${e.text}`)
    .join("\n");

  return [
    "[Script Info]",
    "ScriptType: v4.00+",
    "WrapStyle: 2",
    "ScaledBorderAndShadow: yes",
    `PlayResX: ${input.width}`,
    `PlayResY: ${input.height}`,
    "",
    "[V4+ Styles]",
    "Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding",
    styleLine(input.style),
    "",
    "[Events]",
    "Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text",
    events,
    "",
  ].join("\n");
}
