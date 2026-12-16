/* Is a second sign-in the same account as a connected channel? Pure, so it is tested without a database. */
export type AccountIdentity = { username?: string; displayName?: string };

const norm = (s?: string | null) => (s ?? "").trim().replace(/^@/, "").toLowerCase();

/** The channels this identity is. A username decides alone; a display name only when there is no username. */
export function matchingChannels<T extends { handle: string | null; name: string }>(who: AccountIdentity, chans: T[]): T[] {
  if (who.username) return chans.filter((c) => norm(c.handle) === norm(who.username));
  if (who.displayName) return chans.filter((c) => norm(c.name) === norm(who.displayName));
  return [];
}
