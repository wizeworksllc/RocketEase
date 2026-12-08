import { and, eq, gt, inArray } from "drizzle-orm";
import { db } from "@/db";
import { channel, syncCursor } from "@/db/schema/connections";
import { enqueue } from "@/lib/jobs/boss";

/**
 * Enqueue an insights pull for every insight-capable channel (singleton per channel).
 * A channel waiting out a rate limit is left alone and counted as `waiting`.
 */
export async function enqueueInsightsIngests(workspaceId?: string, since?: string) {
  const rows = await db.select({ id: channel.id, workspaceId: channel.workspaceId, capabilities: channel.capabilities }).from(channel).where(inArray(channel.status, ["healthy", "degraded"]));
  const parked = await db.select({ channelId: syncCursor.channelId }).from(syncCursor).where(and(eq(syncCursor.resource, "insights"), gt(syncCursor.retryAt, new Date())));
  const waitingIds = new Set(parked.map((p) => p.channelId));
  let queued = 0;
  let waiting = 0;
  for (const r of rows) {
    if (workspaceId && r.workspaceId !== workspaceId) continue;
    if (!r.capabilities.insights.organic) continue;
    if (waitingIds.has(r.id)) { waiting++; continue; }
    await enqueue("insights.ingest", { channelId: r.id, since }, { singletonKey: `insights.ingest:${r.id}`, singletonSeconds: 60 });
    queued++;
  }
  return { queued, waiting };
}
