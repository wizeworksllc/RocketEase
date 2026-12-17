/*
 * One check for posts made outside RocketEase on one account (runs inside
 * insights.ingest, so the totals it reads land in the same run). Read-only at
 * the network. A failure is recorded on its own sync cursor and never stops
 * the insights pull. Returns the totals to record.
 */
import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { isProviderError, type ChannelDescriptor, type Credential, type InsightFact, type ProviderAdapter } from "@rocketease/providers";
import { db } from "@/db";
import { syncCursor } from "@/db/schema/connections";
import { contentItem, postVariant, remotePublication } from "@/db/schema/content";
import { sortListed, type OurPost } from "./match";
import { listSince, readOutsideSettings } from "./settings";
import { claimOurs, refreshFound, saveFound, type FoundChannel } from "./store";

export const OUTSIDE_RESOURCE = "posts.outside";
type Ch = FoundChannel & { settings: Record<string, unknown>; createdAt: Date };
type Log = { info: (m: string, d?: Record<string, unknown>) => void; warn: (m: string, d?: Record<string, unknown>) => void };
export type ImportResult = { facts: InsightFact[]; found: number; claimed: number };
const NONE: ImportResult = { facts: [], found: 0, claimed: 0 };

const saveCursor = (channelId: string, set: Partial<typeof syncCursor.$inferInsert>) =>
  db.insert(syncCursor).values({ channelId, resource: OUTSIDE_RESOURCE, ...set }).onConflictDoUpdate({ target: [syncCursor.channelId, syncCursor.resource], set: { ...set, updatedAt: new Date() } });

/** RocketEase's own published posts on this account since `since`, to claim by caption and time. */
async function ourPosts(channelId: string, since: Date): Promise<OurPost[]> {
  const rows = await db.select({ variantId: postVariant.id, remoteId: postVariant.remoteId, publishedAt: postVariant.publishedAt, text: sql<string>`coalesce(${postVariant.textOverride}, ${contentItem.sharedText})` })
    .from(postVariant).innerJoin(contentItem, eq(contentItem.id, postVariant.contentItemId))
    .where(and(eq(postVariant.channelId, channelId), eq(postVariant.status, "published"), eq(contentItem.origin, "rocketease"), gte(postVariant.publishedAt, new Date(since.getTime() - 86_400_000))));
  return rows.flatMap((r) => (r.remoteId && r.publishedAt ? [{ variantId: r.variantId, remoteId: r.remoteId, publishedAt: r.publishedAt, text: r.text }] : []));
}

export async function importOutsidePosts(adapter: ProviderAdapter, cred: Credential, d: ChannelDescriptor, ch: Ch, log: Log, now = new Date()): Promise<ImportResult> {
  const s = readOutsideSettings(ch.settings);
  if (!s.enabled || !adapter.listRecentPosts) return NONE;
  const cursor = await db.query.syncCursor.findFirst({ where: (c, { and, eq }) => and(eq(c.channelId, ch.id), eq(c.resource, OUTSIDE_RESOURCE)) });
  const since = listSince(s, ch.createdAt, cursor?.lastSuccessAt ?? null, now);
  try {
    const posts = await adapter.listRecentPosts(cred, d, { since: since.toISOString(), day: now.toISOString().slice(0, 10) });
    const ids = posts.map((p) => p.remoteId);
    const known = ids.length ? await db.select({ remoteId: remotePublication.remoteId }).from(remotePublication).where(and(eq(remotePublication.channelId, ch.id), inArray(remotePublication.remoteId, ids))) : [];
    const sorted = sortListed(posts, new Set(known.map((k) => k.remoteId)), await ourPosts(ch.id, since));
    for (const c of sorted.claims) await claimOurs(ch.id, c.variantId, c.oldRemoteId, c.post);
    let found = 0;
    for (const p of sorted.fresh) if (await saveFound(ch, p, now)) found++;
    for (const p of sorted.known) await refreshFound(ch, p);
    await saveCursor(ch.id, { lastSuccessAt: now, freshAt: now, lastError: null, attempts: 0 });
    log.info("outside posts checked", { listed: posts.length, found, claimed: sorted.claims.length });
    return { facts: posts.flatMap((p) => p.facts), found, claimed: sorted.claims.length };
  } catch (err) {
    const msg = isProviderError(err) ? `${err.category}: ${err.message}` : String(err);
    await saveCursor(ch.id, { lastError: msg, attempts: (cursor?.attempts ?? 0) + 1 });
    log.warn("outside posts check failed", { err: msg });
    return NONE;
  }
}
