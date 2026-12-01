/*
 * Draw the end card: one full-canvas PNG per placement.
 *
 * The same measured type and logo layers the ad compositor uses, stacked in a
 * fixed order inside the placement's safe zone. A logo is PROBED for contrast
 * before it is used: a dark logo on a black card is invisible, so the next
 * logo in the order is tried, then the brand's mono version, then the name as
 * type. A card is never drawn with a logo nobody can see.
 */
import sharp from "sharp";
import type { BrandKit, LogoRole } from "@/lib/brand/types";
import { gutter as gutterOf, safeRect } from "@/lib/media/canvas/geometry";
import { specFor, type Placement } from "@/lib/media/canvas/specs";
import { renderLogoLayer, renderTextLayer, type LogoLayer } from "@/lib/media/compose/layers";
import { layoutOverlays, type LayoutItem } from "@/lib/media/compose/layout";
import { luminance, swatch, type ResolvedTextLayer } from "@/lib/media/compose/spec";
import { followHandle, followLine, logoCandidates, type EndCardSettings } from "./settings";

export type CardInput = {
  kit: BrandKit | null;
  settings: EndCardSettings;
  /** This video's line, else the brand's. */
  cta: string;
  brandName: string;
  placement: Placement;
  /** Bytes for a brand logo storage key; null when it cannot be read. */
  readLogo: (key: string) => Promise<Buffer | null>;
};

export type CardResult = { png: Buffer; logo: LogoRole | "name"; lines: string[] };

type Palette = { background: string; text: string; dim: string; scrim: boolean };

/** `last_frame` draws on transparency over a dark scrim; the video shows through. */
export function paletteFor(kit: BrandKit | null, background: EndCardSettings["background"]): Palette {
  if (background === "white") return { background: "#ffffff", text: "#0a0a0a", dim: "#525252", scrim: false };
  if (background === "brand") {
    const hex = swatch(kit, "primary");
    const light = luminance(hex) > 0.4;
    return { background: hex, text: light ? "#0a0a0a" : "#ffffff", dim: light ? "#262626" : "#e5e5e5", scrim: false };
  }
  return { background: "#0a0a0a", text: "#ffffff", dim: "#d4d4d4", scrim: background === "last_frame" };
}

/** Alpha-weighted mean luminance of a logo's visible pixels. */
export async function logoLuminance(bytes: Buffer): Promise<number | null> {
  try {
    const { data, info } = await sharp(bytes).resize({ width: 64, withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let sum = 0;
    let weight = 0;
    for (let i = 0; i < data.length; i += info.channels) {
      const a = data[i + 3] / 255;
      if (a < 0.1) continue;
      const hex = `#${[data[i], data[i + 1], data[i + 2]].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
      sum += luminance(hex) * a;
      weight += a;
    }
    return weight ? sum / weight : null;
  } catch {
    return null;
  }
}

const CONTRAST = 0.3;

/** The first logo in the order that can be seen on this background. */
async function chooseLogo(input: CardInput, bg: string): Promise<{ role: LogoRole; bytes: Buffer } | null> {
  const dark = luminance(bg) < 0.4;
  const roles: LogoRole[] = [...logoCandidates(input.kit), dark ? "mono_dark" : "mono_light"];
  for (const role of roles) {
    const key = input.kit?.visual?.logos?.find((l) => l.role === role)?.key;
    const bytes = key ? await input.readLogo(key) : null;
    const lum = bytes ? await logoLuminance(bytes) : null;
    if (bytes && lum !== null && Math.abs(lum - luminance(bg)) >= CONTRAST) return { role, bytes };
  }
  return null;
}

/** Wide logos fill most of the width; any logo taller than a third of the safe area is shrunk. */
async function fitLogo(bytes: Buffer, role: LogoRole, safe: { width: number; height: number }): Promise<LogoLayer | null> {
  const width = Math.round(safe.width * (role === "stacked" ? 0.6 : 0.85));
  const first = await renderLogoLayer(bytes, width);
  const cap = safe.height * 0.33;
  if (!first || first.size.height <= cap) return first;
  return renderLogoLayer(bytes, Math.round(width * (cap / first.size.height)));
}

type Line = { id: string; text: string; family: string; weight: ResolvedTextLayer["fontWeight"]; size: number; color: string };

function textLayer(l: Line, maxWidthPx: number): ResolvedTextLayer {
  return { id: l.id, role: "cta", text: l.text, anchor: "middle_center", align: "center", fontFamily: l.family, fontWeight: l.weight, fontSizePx: l.size, colorHex: l.color, backdrop: "none", backdropHex: "#000000", maxWidthPx };
}

export async function renderEndCard(input: CardInput): Promise<CardResult> {
  const spec = specFor(input.placement);
  const safe = safeRect(spec);
  const gutter = gutterOf(spec);
  const short = Math.min(spec.width, spec.height);
  const pal = paletteFor(input.kit, input.settings.background);
  const heading = input.kit?.visual?.typography?.headingFamily?.trim() || "Inter";
  const body = input.kit?.visual?.typography?.bodyFamily?.trim() || "Inter";

  const chosen = await chooseLogo(input, pal.scrim ? "#000000" : pal.background);
  const logo = chosen ? await fitLogo(chosen.bytes, chosen.role, safe) : null;
  const follow = input.settings.follow ? followLine(followHandle(input.kit, spec.network)) : null;
  // Read on a phone held at arm's length: the call to action is the biggest thing on screen.
  const lines: Line[] = [
    ...(logo ? [] : [{ id: "name", text: input.brandName, family: heading, weight: "bold" as const, size: Math.round(short * 0.1), color: pal.text }]),
    { id: "cta", text: input.cta.trim(), family: heading, weight: "bold" as const, size: Math.round(short * 0.13), color: pal.text },
    { id: "link", text: input.settings.link.trim(), family: body, weight: "medium" as const, size: Math.round(short * 0.068), color: pal.dim },
    { id: "follow", text: follow ?? "", family: body, weight: "regular" as const, size: Math.round(short * 0.058), color: pal.dim },
  ].filter((l) => l.text);

  const texts = await Promise.all(lines.map(async (l) => ({ id: l.id, layer: await renderTextLayer(textLayer(l, safe.width)) })));
  const items: LayoutItem[] = [
    ...(logo ? [{ id: "logo", anchor: "middle_center" as const, size: logo.size }, { id: "gap", anchor: "middle_center" as const, size: { width: 0, height: gutter } }] : []),
    ...texts.flatMap((t) => [...(t.id === "follow" ? [{ id: "gap2", anchor: "middle_center" as const, size: { width: 0, height: gutter * 2 } }] : []), { id: t.id, anchor: "middle_center" as const, size: t.layer.size }]),
  ];
  const placed = new Map(layoutOverlays(items, safe, gutter).map((p) => [p.id, p.rect]));
  const draws = [
    ...(logo && placed.get("logo") ? [{ input: logo.buffer, left: placed.get("logo")!.x, top: placed.get("logo")!.y }] : []),
    ...texts.flatMap((t) => { const r = placed.get(t.id); return r ? [{ input: t.layer.buffer, left: r.x, top: r.y }] : []; }),
  ];

  const ground = pal.scrim ? { r: 0, g: 0, b: 0, alpha: 0.6 } : pal.background;
  const png = await sharp({ create: { width: spec.width, height: spec.height, channels: 4, background: ground } }).composite(draws).png().toBuffer();
  return { png, logo: chosen?.role ?? "name", lines: lines.map((l) => l.text) };
}
