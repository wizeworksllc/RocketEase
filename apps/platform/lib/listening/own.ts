/** A handle as networks disagree on it: no "@", lower case. Pure. */
export const normHandle = (h: string | null | undefined) => (h ?? "").trim().replace(/^@/, "").toLowerCase();

/** Drops posts written by the workspace's own accounts: the page promises mentions by others only. */
export function withoutOwn<T extends { author: { handle?: string; name: string } }>(items: T[], own: Set<string>): T[] {
  if (own.size === 0) return items;
  return items.filter((it) => !own.has(normHandle(it.author.handle ?? it.author.name)));
}
