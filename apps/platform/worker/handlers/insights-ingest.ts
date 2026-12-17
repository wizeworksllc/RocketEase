import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { isProviderError, type InsightFact } from "@rocketease/providers";
import { db } from "@/db";
import { metricFact } from "@/db/schema/analytics";
import { syncCursor } from "@/db/schema/connections";
import { remotePublication } from "@/db/schema/content";
import { isBackingOff, rateLimitRetryAt } from "@/lib/analytics/backoff";
import type { JobPayloads } from "@/lib/jobs/queues";
import { getAdapter, loadCredential, toDescriptor } from "@/lib/providers";
import { importOutsidePosts } from "@/lib/outside/import";
import type { HandlerContext } from "./index";

const RESOURCE = "insights";
const LOOKBACK_DAYS = 3; // providers revise recent days; always re-pull a short tail
const INITIAL_DAYS = 28;
const dayStr = (d: Date) => d.toISOString().slice(0, 10);
const oldestDay = (posts: { publishedAt: Date | null }[]) => posts.reduce<string | undefined>((min, p) => (p.publishedAt && (!min || dayStr(p.publishedAt) < min) ? dayStr(p.publishedAt) : min), undefined);
type Ch = { id: string; organizationId: string; workspaceId: string; name: string; network: string };
type Cursor = { freshAt: Date | null; attempts: number; retryAt: Date | null; lastError: string | null } | undefined;
const RATE_LIMITED = "rate_limit:";
const changed = (v: string) => sql`${metricFact.value} is distinct from ${v}::numeric(18, 2)`;

/** Upsert facts; an unchanged fact is not written at all, a changed one bumps revision. */
async function upsertFacts(ch: Ch, facts: InsightFact[]) {
  let inserted = 0;
  let updated = 0;
  for (const f of facts) {
    const [row] = await db
      .insert(metricFact)
      .values({ organizationId: ch.organizationId, workspaceId: ch.workspaceId, channelId: ch.id, entity: f.entity, remoteId: f.remoteId ?? "", metric: f.metric, day: f.day, value: String(f.value), source: f.source })
      .onConflictDoUpdate({
        target: [metricFact.channelId, metricFact.entity, metricFact.remoteId, metricFact.metric, metricFact.day, metricFact.scope],
        set: { value: String(f.value), source: f.source, freshAt: sql`case when ${changed(String(f.value))} then now() else ${metricFact.freshAt} end`, revision: sql`case when ${changed(String(f.value))} then ${metricFact.revision} + 1 else ${metricFact.revision} end` },
        setWhere: sql`${changed(String(f.value))} or ${metricFact.source} is distinct from ${f.source}`,
      })
      .returning({ created: sql<boolean>`(xmax = 0)` });
    if (row?.created) inserted++;
    else if (row) updated++;
  }
  return { inserted, updated, unchanged: facts.length - inserted - updated };
}

const saveCursor = (channelId: string, set: Partial<typeof syncCursor.$inferInsert>) =>
  db.insert(syncCursor).values({ channelId, resource: RESOURCE, ...set }).onConflictDoUpdate({ target: [syncCursor.channelId, syncCursor.resource], set: { ...set, updatedAt: new Date() } });

/** A failure is recorded; a rate limit parks the channel instead of throwing, so pg-boss does not retry into it. */
async function recordFailure(ch: Ch, cursor: Cursor, err: unknown, l: HandlerContext["log"]) {
  const msg = isProviderError(err) ? `${err.category}: ${err.message}` : String(err);
  const attempts = (cursor?.attempts ?? 0) + 1;
  if (isProviderError(err) && err.category === "rate_limit") {
    // Only rate limits in a row double the wait; any other failure before them starts at 5 minutes.
    const streak = cursor?.lastError?.startsWith(RATE_LIMITED) ? attempts : 1;
    const retryAt = rateLimitRetryAt(streak, err.retryAfterSeconds, new Date());
    await saveCursor(ch.id, { lastError: msg, attempts: streak, retryAt });
    l.warn("insights rate limited; channel waits", { attempts: streak, retryAt: retryAt.toISOString() });
    return;
  }
  await saveCursor(ch.id, { lastError: msg, attempts });
  if (isProviderError(err) && err.category === "permission") return l.warn("insights lost permission", { err: msg });
  throw err;
}

/** Pull organic insights for one channel (channel series + posts published in the window). */
export async function insightsIngest(data: JobPayloads["insights.ingest"], ctx: HandlerContext) {
  const ch = await db.query.channel.findFirst({ where: (c, { eq }) => eq(c.id, data.channelId) });
  if (!ch || !["healthy", "degraded"].includes(ch.status) || !ch.capabilities.insights.organic) return;
  const l = ctx.log.child({ channelId: ch.id });
  const cursor = await db.query.syncCursor.findFirst({ where: (s, { and, eq }) => and(eq(s.channelId, ch.id), eq(s.resource, RESOURCE)) });
  if (isBackingOff(cursor?.retryAt, new Date())) return l.info("insights skipped: waiting out a rate limit", { retryAt: cursor?.retryAt?.toISOString() });
  const conn = await db.query.providerConnection.findFirst({ where: (c, { eq }) => eq(c.id, ch.connectionId) });
  if (!conn) return;
  const adapter = getAdapter(conn.provider);
  if (!adapter.fetchInsights) return;
  const until = new Date();
  const since = data.since ? new Date(data.since) : cursor?.freshAt ? new Date(cursor.freshAt.getTime() - LOOKBACK_DAYS * 86_400_000) : new Date(until.getTime() - INITIAL_DAYS * 86_400_000);
  try {
    const cred = await loadCredential(conn);
    // Posts made in the network's own app join first, so their totals land in this same run.
    const outside = await importOutsidePosts(adapter, cred, toDescriptor(ch), ch, l);
    const posts = await db.select({ remoteId: remotePublication.remoteId, publishedAt: remotePublication.publishedAt }).from(remotePublication).where(and(eq(remotePublication.channelId, ch.id), eq(remotePublication.state, "published"), gte(remotePublication.publishedAt, new Date(since.getTime() - 30 * 86_400_000))));
    const page = await adapter.fetchInsights(cred, toDescriptor(ch), { since: dayStr(since), until: dayStr(until), postRemoteIds: posts.map((p) => p.remoteId), postsPublishedFrom: oldestDay(posts) });
    const counts = await upsertFacts(ch, [...page.facts, ...outside.facts]);
    // A partial page is a success: name what the network turned down, keep the rest.
    const retired = page.unsupportedMetrics?.length ? `${ch.name}: ${ch.network} rejected these metric names — ${page.unsupportedMetrics.join(", ")}. Every other metric is up to date.` : null;
    await saveCursor(ch.id, { freshAt: until, lastSuccessAt: until, lastError: retired, attempts: 0, retryAt: null });
    if (retired) l.warn("insights metric names rejected by provider", { unsupported: page.unsupportedMetrics });
    l.info("insights ingested", { facts: page.facts.length, ...counts, posts: posts.length, outsideFound: outside.found });
  } catch (err) {
    await recordFailure(ch, cursor, err, l);
  }
}

/** Every insight-capable channel in the given workspaces (or all). */
export async function insightChannels(workspaceIds?: string[]) {
  const rows = await db.query.channel.findMany({ where: (c, { and, inArray: inArr }) => and(inArr(c.status, ["healthy", "degraded"]), ...(workspaceIds ? [inArray(c.workspaceId, workspaceIds)] : [])) });
  return rows.filter((c) => c.capabilities.insights.organic);
}
