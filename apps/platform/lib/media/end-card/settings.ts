/*
 * The end card: the last seconds of every video, set once in Brand.
 *
 * Pure and client-safe. Stored on `workspace.settings.endCard`, beside the
 * brand kit and not inside it: it is a tool BUILT FROM the kit (logo, links,
 * handles), like Link in bio. Nothing here is invented — an empty field is
 * left off the card, never filled with a guess.
 */
import type { UgcEndCard } from "@/db/schema/ugc";
import type { BrandKit, LogoRole } from "@/lib/brand/types";

export const END_CARD_BACKGROUNDS = ["black", "white", "brand", "last_frame"] as const;
export type EndCardBackground = (typeof END_CARD_BACKGROUNDS)[number];

export const END_CARD_HOLDS = [2000, 2500, 3000] as const;
export type EndCardHold = (typeof END_CARD_HOLDS)[number];

export type EndCardSettings = {
  /** On for every new video. One video can still switch it off. */
  on: boolean;
  cta: string;
  /** An address shown as text. Empty: no link line. */
  link: string;
  follow: boolean;
  background: EndCardBackground;
  holdMs: EndCardHold;
};

export const END_CARD_LIMITS = { cta: 32, link: 120 } as const;
/** The last shot dissolves into the card over this long. */
export const END_CARD_FADE_MS = 400;

export const BACKGROUND_LABELS: Record<EndCardBackground, string> = {
  black: "Black",
  white: "White",
  brand: "Brand colour",
  last_frame: "Last frame, darkened",
};

/** The user's order: the logo shape that fits a tall card first, the name as type last. */
export const LOGO_ORDER: LogoRole[] = ["stacked", "horizontal", "primary", "wordmark"];

const pick = <T>(list: readonly T[], value: unknown, fallback: T): T => (list.includes(value as T) ? (value as T) : fallback);
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Defaults come from the kit, so a workspace with a website already has a link line. */
export function defaultEndCard(kit: BrandKit | null): EndCardSettings {
  return { on: true, cta: "", link: displayLink(kit?.identity?.website ?? ""), follow: true, background: "black", holdMs: 2500 };
}

/** A stored value read back. Anything unreadable falls back to the default, field by field. */
export function readEndCard(settings: unknown, kit: BrandKit | null): EndCardSettings {
  const base = defaultEndCard(kit);
  const raw = (settings as { endCard?: Record<string, unknown> } | null)?.endCard;
  if (!raw || typeof raw !== "object") return base;
  return {
    on: typeof raw.on === "boolean" ? raw.on : base.on,
    cta: typeof raw.cta === "string" ? text(raw.cta, END_CARD_LIMITS.cta) : base.cta,
    link: typeof raw.link === "string" ? displayLink(text(raw.link, END_CARD_LIMITS.link)) : base.link,
    follow: typeof raw.follow === "boolean" ? raw.follow : base.follow,
    background: pick(END_CARD_BACKGROUNDS, raw.background, base.background),
    holdMs: pick(END_CARD_HOLDS, raw.holdMs, base.holdMs),
  };
}

/** People cannot tap a link inside a video, so it is shown the way they would type it. */
export function displayLink(url: string): string {
  return url.trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/+$/, "");
}

/** Every address the kit already knows, for the link picker. */
export function linkChoices(kit: BrandKit | null): string[] {
  const all = [kit?.identity?.website ?? "", ...(kit?.identity?.links ?? []).map((l) => l.url)].map(displayLink).filter(Boolean);
  return [...new Set(all)];
}

/** One video's card for its plan: its own choice, else the brand's. Null: no card. */
export function videoEndCard(own: UgcEndCard | null | undefined, brand: EndCardSettings): { cta?: string } | null {
  if (!(own ? own.on : brand.on)) return null;
  const cta = own?.cta?.trim().slice(0, END_CARD_LIMITS.cta);
  return cta ? { cta } : {};
}

/** A placement's network, as Channel presence names them. Reels is Instagram first. */
const NETWORKS: Record<string, string[]> = { meta: ["instagram", "facebook"], tiktok: ["tiktok"], youtube: ["youtube"] };

/** The handle for one network, from Channel presence. None: no follow line. */
export function followHandle(kit: BrandKit | null, network: string): string | null {
  for (const n of NETWORKS[network] ?? [network]) {
    const handle = kit?.channels?.find((c) => c.network === n)?.handle?.trim().replace(/^@+/, "");
    if (handle) return `@${handle}`;
  }
  return null;
}

export const followLine = (handle: string | null) => (handle ? `Follow ${handle} for more` : null);

/** The roles to try, best first. The caller probes each for contrast. */
export const logoCandidates = (kit: BrandKit | null): LogoRole[] =>
  LOGO_ORDER.filter((role) => kit?.visual?.logos?.some((l) => l.role === role && l.key));
