import { and, eq, gt, inArray, isNotNull, max } from "drizzle-orm";
import { db } from "@/db";
import { channel, syncCursor, webhookReceipt } from "@/db/schema/connections";
import { postVariant } from "@/db/schema/content";
import { enqueue } from "@/lib/jobs/boss";
import { inboxPollDue, JUST_PUBLISHED_MS, POLL_ONLY_EVERY_MS, WEBHOOK_SILENCE_MS } from "./cadence";

/** Newest publish per channel inside the just-published window. */
async function recentPublishes(now: number) {
  const rows = await db
    .select({ channelId: postVariant.channelId, at: max(postVariant.publishedAt) })
    .from(postVariant)
    .where(and(eq(postVariant.status, "published"), gt(postVariant.publishedAt, new Date(now - JUST_PUBLISHED_MS))))
    .groupBy(postVariant.channelId);
  return new Map(rows.map((r) => [r.channelId, r.at]));
}

/** Provider + remote id of every channel a webhook reached lately. */
async function recentWebhooks(now: number) {
  const rows = await db
    .selectDistinct({ provider: webhookReceipt.provider, remoteId: webhookReceipt.channelRemoteId })
    .from(webhookReceipt)
    .where(and(gt(webhookReceipt.receivedAt, new Date(now - WEBHOOK_SILENCE_MS)), isNotNull(webhookReceipt.channelRemoteId)));
  return new Set(rows.map((r) => `${r.provider}:${r.remoteId}`));
}

type Row = { id: string; provider: string; remoteId: string; capabilities: typeof channel.$inferSelect.capabilities };

/** A DM channel no webhook has reached lately is read more often when quiet (cadence.ts). */
const quietEvery = (r: Row, hooked: Set<string>) => (r.capabilities.inbox.messages && !hooked.has(`${r.provider}:${r.remoteId}`) ? POLL_ONLY_EVERY_MS : undefined);

/**
 * Enqueue an inbox poll for every channel that can receive inbox items.
 * Singleton keys mean an already-queued poll for a channel is skipped.
 */
export async function enqueueInboxSyncs(reason: "scheduled" | "manual" = "scheduled") {
  const now = Date.now();
  const rows = await db
    .select({ id: channel.id, provider: channel.provider, remoteId: channel.remoteId, workspaceId: channel.workspaceId, organizationId: channel.organizationId, capabilities: channel.capabilities })
    .from(channel)
    .where(inArray(channel.status, ["healthy", "degraded"]));
  const cursors = await db.select({ channelId: syncCursor.channelId, freshAt: syncCursor.freshAt, lastSuccessAt: syncCursor.lastSuccessAt }).from(syncCursor).where(eq(syncCursor.resource, "inbox"));
  const byChannel = new Map(cursors.map((c) => [c.channelId, c]));
  const scheduled = reason === "scheduled";
  const published = scheduled ? await recentPublishes(now) : new Map<string, Date | null>();
  const hooked = scheduled ? await recentWebhooks(now) : new Set<string>();
  let n = 0;
  for (const r of rows) {
    const c = r.capabilities.inbox;
    if (!c.comments && !c.mentions && !c.messages && !c.reviews) continue;
    if (scheduled && !inboxPollDue(byChannel.get(r.id), now, published.get(r.id), quietEvery(r, hooked))) continue;
    await enqueue("inbox.sync", { channelId: r.id, workspaceId: r.workspaceId, organizationId: r.organizationId, reason }, { singletonKey: `inbox.sync:${r.id}`, singletonSeconds: 60 });
    n++;
  }
  return n;
}
