/*
 * Caption style in the brand's colours. Geometry stays the placement's; only
 * ink, outline, face and the word-by-word highlight come from the kit.
 */
import type { BrandKit } from "@/lib/brand/types";
import type { CanvasSpec } from "@/lib/media/canvas/specs";
import { luminance, swatch } from "@/lib/media/compose/spec";
import type { CaptionLook } from "@/lib/media/plan/types";
import { DEFAULT_HIGHLIGHT, styleForPlacement, type CaptionStyle } from "./ass";

/** WCAG contrast ratio, 1 to 21. */
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** The kit's own accent, when it has one that stands out from the outline (3:1, WCAG non-text). */
export function highlightFor(kit: BrandKit | null, outlineHex: string): string {
  const declared = kit?.visual?.palette?.some((s) => s.role === "accent" && s.hex);
  const accent = swatch(kit, "accent");
  return declared && contrast(accent, outlineHex) >= 3 ? accent : DEFAULT_HIGHLIGHT;
}

export function brandCaptionStyle(spec: CanvasSpec, kit: BrandKit | null, look: CaptionLook): CaptionStyle {
  const outlineHex = swatch(kit, "primary");
  return styleForPlacement(
    spec,
    {
      fontFamily: kit?.visual?.typography?.bodyFamily?.trim() || "",
      textHex: swatch(kit, "surface"),
      outlineHex,
      ...(look.style === "word" ? { highlightHex: highlightFor(kit, outlineHex) } : {}),
    },
    look,
  );
}
