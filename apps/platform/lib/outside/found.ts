/*
 * What a found post keeps on its variant (`post_variant.settings.outside`).
 * Pure, so the list, the detail page and the Grid read it the same way.
 */
export type FoundInfo = { foundAt: string; coverKey: string | null; durationSeconds: number | null; width: number | null; height: number | null };

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

export function foundInfo(settings: Record<string, unknown> | null | undefined): FoundInfo | null {
  const o = settings?.outside as Record<string, unknown> | undefined;
  if (!o || typeof o.foundAt !== "string") return null;
  return { foundAt: o.foundAt, coverKey: typeof o.coverKey === "string" ? o.coverKey : null, durationSeconds: num(o.durationSeconds), width: num(o.width), height: num(o.height) };
}

/** "Made in the TikTok app": the network's own app, by name. */
export const madeInLabel = (networkLabel: string) => `Made in the ${networkLabel} app`;

/** A copy of a found post's settings without what only the found post has, for "Use in a new post". */
export function withoutFound(settings: Record<string, unknown>): Record<string, unknown> {
  const { outside: _drop, ...rest } = settings;
  return rest;
}
