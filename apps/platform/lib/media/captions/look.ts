/*
 * How burned-in captions look: style, position, size. Client-safe.
 *
 * Plan data and workspace settings are jsonb, so both are read through
 * `readCaptionLook`, which coerces field by field and never throws.
 */
import {
  CAPTION_POSITIONS,
  CAPTION_SIZES,
  CAPTION_STYLES,
  DEFAULT_CAPTION_LOOK,
  type CaptionLook,
  type CaptionPlan,
  type CaptionPosition,
  type CaptionSize,
  type CaptionStyleKey,
} from "@/lib/media/plan/types";

const pick = <T extends string>(allowed: readonly T[], value: unknown, fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

/** Anything in, a valid look out. A bad field falls back alone; the rest is kept. */
export function readCaptionLook(value: unknown): CaptionLook {
  const v = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    style: pick(CAPTION_STYLES, v.style, DEFAULT_CAPTION_LOOK.style),
    position: pick(CAPTION_POSITIONS, v.position, DEFAULT_CAPTION_LOOK.position),
    size: pick(CAPTION_SIZES, v.size, DEFAULT_CAPTION_LOOK.size),
  };
}

/** The workspace's default look, from `workspace.settings.captionLook`. */
export const brandCaptionLook = (settings: Record<string, unknown> | null | undefined): CaptionLook =>
  readCaptionLook(settings?.captionLook);

export const CAPTION_LABELS: {
  styles: Record<CaptionStyleKey, string>;
  positions: Record<CaptionPosition, string>;
  sizes: Record<CaptionSize, string>;
} = {
  styles: { bold: "Bold", clean: "Clean", word: "Word by word" },
  positions: { top: "Top", middle: "Middle", bottom: "Bottom" },
  sizes: { small: "Small", medium: "Medium", large: "Large" },
};

/** Multiplies the placement's base caption size. */
export const CAPTION_SIZE_SCALE: Record<CaptionSize, number> = { small: 0.8, medium: 1, large: 1.25 };

/** ASS numpad alignment: 8 top centre, 5 middle centre, 2 bottom centre. */
export const CAPTION_ALIGNMENT: Record<CaptionPosition, 2 | 5 | 8> = { top: 8, middle: 5, bottom: 2 };

const sameLook = (a: CaptionLook, b: CaptionLook) => a.style === b.style && a.position === b.position && a.size === b.size;

export type CaptionsFingerprint = { burnIn: boolean; look?: CaptionLook };

/**
 * The part of the captions that reaches pixels, for the render fingerprint.
 * Undefined for the default, so renders made before looks existed stay current.
 */
export function captionsFingerprint(captions: CaptionPlan | undefined): CaptionsFingerprint | undefined {
  if (!captions) return undefined;
  if (captions.burnIn === false) return { burnIn: false };
  const look = readCaptionLook(captions.look);
  return sameLook(look, DEFAULT_CAPTION_LOOK) ? undefined : { burnIn: true, look };
}
