/*
 * Post naming. Pure string helpers, deliberately free of any db import so the
 * composer, the server actions and their tests share one definition.
 */

/** What rows were called before every post had a title; still recognised as ours. */
export const LEGACY_DEFAULT_TITLE = "Untitled post";
export const TITLE_MAX = 60;
export const TITLE_REQUIRED = "Give this post a title. It names the post in Calendar and Content.";

export const TITLE_KINDS = ["Post", "Video", "Photo", "Carousel", "Ad"] as const;
export type TitleKind = (typeof TITLE_KINDS)[number];
export type TitleContext = { kind?: TitleKind; at?: Date; timeZone?: string };

// Fixed English abbreviations: Intl's en-GB says "Sept", Postgres's 'Mon' says "Sep".
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FALLBACK = new RegExp(`^(${TITLE_KINDS.join("|")}) · \\d{1,2} (${MONTHS.join("|")})$`);

/** The kind a post's media makes it, for naming only. */
export function titleKind(assetKinds: readonly string[]): TitleKind {
  if (assetKinds.includes("video")) return "Video";
  const images = assetKinds.filter((k) => k === "image").length;
  if (images > 1) return "Carousel";
  return images === 1 ? "Photo" : "Post";
}

function dayAndMonth(at: Date, timeZone: string): { day: number; month: number } {
  try {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone, day: "numeric", month: "numeric" }).formatToParts(at);
    const n = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    return { day: n("day"), month: n("month") - 1 };
  } catch {
    return { day: at.getUTCDate(), month: at.getUTCMonth() };
  }
}

/** "Post · 3 Dec": the name of a post with no text yet. */
export function fallbackTitle(ctx: TitleContext = {}): string {
  const { day, month } = dayAndMonth(ctx.at ?? new Date(), ctx.timeZone ?? "UTC");
  return `${ctx.kind ?? "Post"} · ${day} ${MONTHS[month]}`;
}

/** The first line of the text, cut to TITLE_MAX on a word; the fallback when there is none. */
export function deriveTitle(text: string, ctx: TitleContext = {}): string {
  const line = text
    .split("\n")
    .map((l) => l.trim())
    .find(Boolean);
  if (!line) return fallbackTitle(ctx);
  const clean = line.replace(/\s+/g, " ");
  if (clean.length <= TITLE_MAX) return clean;
  const cut = clean.slice(0, TITLE_MAX);
  const space = cut.lastIndexOf(" ");
  return `${(space > 30 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

export const isFallbackTitle = (title: string) => title === LEGACY_DEFAULT_TITLE || FALLBACK.test(title);

/** True when the stored title is one we generated, so it is safe to keep in sync. */
export const isAutoTitle = (title: string, textItWasDerivedFrom: string) =>
  isFallbackTitle(title) || title === deriveTitle(textItWasDerivedFrom);

export const titleProblem = (title: string): string | null => (title.trim() ? null : TITLE_REQUIRED);

export type TitleUpdate = { sent?: string; stored: string; storedText: string; text: string; ctx: TitleContext };

/**
 * The title a save stores. `sent` undefined means the caller has no title field,
 * so an auto title follows the text; an empty one is refused.
 */
export function nextTitle(u: TitleUpdate): { title: string } | { error: string } {
  const tracking = isAutoTitle(u.stored, u.storedText);
  if (u.sent === undefined) return { title: tracking ? deriveTitle(u.text, u.ctx) : u.stored };
  const sent = u.sent.trim();
  if (!sent) return { error: TITLE_REQUIRED };
  return { title: sent === u.stored && tracking ? deriveTitle(u.text, u.ctx) : sent };
}
