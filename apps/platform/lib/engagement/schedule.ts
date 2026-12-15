import { and, eq, gt, inArray, max } from "drizzle-orm";
import { db } from "@/db";
import { channel, syncCursor } from "@/db/schema/connections";
import { postVariant } from "@/db/schema/content";
import { enqueue } from "@/lib/jobs/boss";
import { inboxPollDue, JUST_PUBLISHED_MS } from "./cadence";

/** Newest publish per channel inside the just-published window. */
async function recentPublishes(now: number) {
  const rows = await db
    .select({ channelId: postVariant.channelId, at: max(postVariant.publishedAt) })
    .from(postVariant)
    .where(and(eq(postVariant.status, "published"), gt(postVariant.publishedAt, new Date(now - JUST_PUBLISHED_MS))))
    .groupBy(postVariant.channelId);
  return new Map(rows.map((r) => [r.channelId, r.at]));
}

/**
 * Enqueue an inbox poll for every channel that can receive inbox items.
 * Singleton keys mean an already-queued poll for a channel is skipped.
 */
export async function enqueueInboxSyncs(reason: "scheduled" | "manual" = "scheduled") {
  const now = Date.now();
  const rows = await db.select({ id: channel.id, workspaceId: channel.workspaceId, organizationId: channel.organizationId, capabilities: channel.capabilities }).from(channel).where(inArray(channel.status, ["healthy", "degraded"]));
  const cursors = await db.select({ channelId: syncCursor.channelId, freshAt: syncCursor.freshAt, lastSuccessAt: syncCursor.lastSuccessAt }).from(syncCursor).where(eq(syncCursor.resource, "inbox"));
  const byChannel = new Map(cursors.map((c) => [c.channelId, c]));
  const published = reason === "scheduled" ? await recentPublishes(now) : new Map<string, Date | null>();
  let n = 0;
  for (const r of rows) {
    const c = r.capabilities.inbox;
    if (!c.comments && !c.mentions && !c.messages && !c.reviews) continue;
    if (reason === "scheduled" && !inboxPollDue(byChannel.get(r.id), now, published.get(r.id))) continue;
    await enqueue("inbox.sync", { channelId: r.id, workspaceId: r.workspaceId, organizationId: r.organizationId, reason }, { singletonKey: `inbox.sync:${r.id}`, singletonSeconds: 60 });
    n++;
  }
  return n;
}
