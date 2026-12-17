import { eq } from "drizzle-orm";
import { ProviderError } from "@rocketease/providers";
import { db } from "@/db";
import { channel } from "@/db/schema/connections";
import type { JobPayloads } from "@/lib/jobs/queues";
import { emit } from "@/lib/jobs/outbox";
import { notifyChannelHealth } from "@/lib/notifications/health";
import { getAdapter, loadCredential, sealChannelToken } from "@/lib/providers";
import type { ChannelDescriptor, Credential, ProviderAdapter } from "@rocketease/providers";
import type { HandlerContext } from "./index";

/**
 * Re-describe a channel: capabilities, identity, and health. Maps provider
 * errors to connection states (integrations.md). Idempotent.
 */
export async function channelSync(data: JobPayloads["channel.sync"], ctx: HandlerContext) {
  const ch = await db.query.channel.findFirst({ where: (c, { eq }) => eq(c.id, data.channelId) });
  if (!ch || ch.status === "disconnected") return;
  const conn = await db.query.providerConnection.findFirst({ where: (c, { eq }) => eq(c.id, ch.connectionId) });
  if (!conn) return;
  const l = ctx.log.child({ channelId: ch.id, provider: ch.provider, reason: data.reason });

  try {
    const adapter = getAdapter(conn.provider);
    const cred = await loadCredential(conn);
    const d = await adapter.describeChannel(cred, ch.remoteId, ch.kind);
    const publishable = d.capabilities.formats.length > 0;
    const probe = adapter.healthCheck ? await adapter.healthCheck(cred, d) : { tokenOk: true, permissionsOk: publishable, missingScopes: [], message: undefined };
    const status = !probe.tokenOk ? "action_required" : publishable && probe.permissionsOk ? "healthy" : "degraded";
    const message = probe.message ?? (publishable ? undefined : (d.capabilities.reasons?.formats ?? "Limited permissions"));
    await db
      .update(channel)
      .set({
        name: d.name,
        handle: d.handle ?? null,
        avatarUrl: d.avatarUrl ?? null,
        capabilities: d.capabilities,
        channelSecret: d.channelToken ? sealChannelToken(ch.id, d.channelToken) : ch.channelSecret,
        status,
        health: { tokenOk: probe.tokenOk, permissionsOk: probe.tokenOk && probe.permissionsOk && publishable, lastCheckedAt: new Date().toISOString(), message },
        lastSyncAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(channel.id, ch.id));
    l.info("channel synced", { status, missingScopes: probe.missingScopes });
    if (status !== "action_required") await afterSync(adapter, cred, d, ch, data.reason, l);
    if (await notifyChannelHealth(ch, ch.status, status, message)) l.info("connection health notice sent", { from: ch.status, to: status });
  } catch (err) {
    const pe = err instanceof ProviderError ? err : null;
    const status = pe?.category === "permission" ? "action_required" : pe?.category === "deleted" ? "revoked" : "degraded";
    await db
      .update(channel)
      .set({
        status,
        health: { tokenOk: pe?.category !== "permission", permissionsOk: false, lastCheckedAt: new Date().toISOString(), message: pe?.message ?? "Sync failed", errorCategory: pe?.category ?? "unknown" },
        updatedAt: new Date(),
      })
      .where(eq(channel.id, ch.id));
    l.warn("channel sync failed", { status, err });
    if (await notifyChannelHealth(ch, ch.status, status, pe?.message)) l.info("connection health notice sent", { from: ch.status, to: status });
    if (pe && !pe.retryable) return; // permanent: don't burn retries
    throw err;
  }
}

type Row = { id: string; organizationId: string; workspaceId: string };

/**
 * Re-ask for webhooks every sync (idempotent, and a Page can drop the app), then
 * read the inbox right away when a person pressed "Check now".
 */
async function afterSync(adapter: ProviderAdapter, cred: Credential, d: ChannelDescriptor, ch: Row, reason: JobPayloads["channel.sync"]["reason"], l: HandlerContext["log"]) {
  if (adapter.subscribeWebhooks) {
    await adapter.subscribeWebhooks(cred, d).then(
      () => l.info("webhooks subscribed"),
      (err) => l.warn("webhook subscription failed", { err: err instanceof Error ? err.message : String(err) }),
    );
  }
  if (reason !== "manual") return;
  await emit(db, "inbox.sync", { channelId: ch.id, workspaceId: ch.workspaceId, organizationId: ch.organizationId, reason: "manual" }, { organizationId: ch.organizationId, workspaceId: ch.workspaceId, dedupeKey: `inbox.sync:manual:${ch.id}:${Date.now()}` });
  // Insights also brings in posts made in the network's own app (lib/outside/import.ts).
  await emit(db, "insights.ingest", { channelId: ch.id }, { organizationId: ch.organizationId, workspaceId: ch.workspaceId, dedupeKey: `insights.ingest:manual:${ch.id}:${Date.now()}` });
}
