import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { instagramUnsendId } from "@rocketease/providers";
import { db, type Db } from "@/db";
import { automationRun } from "@/db/schema/automations";
import { channel, webhookReceipt, type Channel } from "@/db/schema/connections";
import { conversation, message } from "@/db/schema/engagement";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

// Serialize overlapping receipt, poll and delete transactions for this Instagram account.
// Different workspace copies share the provider unsend, but never a local deletion.
async function lock(tx: Tx, account: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${"instagram:" + account}, 0))`);
}

async function hasUnsend(tx: Tx, account: string, mid: string) {
  await lock(tx, account);
  return tx.query.webhookReceipt.findFirst({
    columns: { id: true },
    where: and(eq(webhookReceipt.provider, "meta"), eq(webhookReceipt.eventId, instagramUnsendId(account, mid))),
  });
}

export async function suppressInstagramDelivery(tx: Tx, ch: Channel, mid: string) {
  if (await hasUnsend(tx, ch.remoteId, mid)) return true;
  // Check before resolving identities. A replay must not recreate contact or preview data.
  return Boolean(await tx.query.message.findFirst({
    columns: { id: true }, where: and(eq(message.channelId, ch.id), eq(message.remoteId, mid)),
  }));
}

/** An echo may have beaten the send response. Keep one sent row with its original author and never revive a removal. */
export async function reconcileInstagramEcho(tx: Tx, ch: Channel, pending: typeof message.$inferSelect, mid: string) {
  const unsent = await hasUnsend(tx, ch.remoteId, mid);
  const echo = await tx.query.message.findFirst({ where: and(eq(message.channelId, ch.id), eq(message.remoteId, mid)) });
  if (echo && echo.id !== pending.id) {
    if (echo.conversationId !== pending.conversationId || echo.direction !== "outbound" || echo.idempotencyKey) {
      throw new Error("Instagram returned a message that belongs to another send.");
    }
    await tx.delete(message).where(eq(message.id, echo.id));
  }
  return unsent ? "unsent" as const : echo?.removal ?? null;
}

async function erase(tx: Tx, channelId: string, mid: string, reason: "deleted" | "unsent") {
  const m = await tx.query.message.findFirst({
    where: and(eq(message.channelId, channelId), eq(message.remoteId, mid), isNull(message.removal),
      inArray(message.deliveryState, ["received", "sent"])),
  });
  if (!m) return false;
  const [thread] = await tx.select().from(conversation).where(and(eq(conversation.id, m.conversationId),
    eq(conversation.channelId, channelId), eq(conversation.kind, "message"))).for("update");
  if (!thread) return false;
  await tx.update(message).set({ removal: reason, body: "", attachments: [], moderation: null, error: null })
    .where(eq(message.id, m.id));
  // Old condition snapshots can contain the matched message or an attachment URL.
  await tx.update(automationRun).set({
    evaluation: sql`jsonb_set(jsonb_set(${automationRun.evaluation}, '{results}', '[]'), '{explanation}', '"Message removed"')`,
  }).where(and(eq(automationRun.workspaceId, m.workspaceId), eq(automationRun.triggerType, "inbox.message_received"),
    eq(automationRun.triggerRefId, m.id)));
  const scope = and(eq(message.conversationId, thread.id), isNull(message.removal), inArray(message.deliveryState, ["received", "sent"]));
  const recent = await tx.select({ body: message.body }).from(message)
    .where(scope).orderBy(desc(message.occurredAt), desc(message.createdAt)).limit(1);
  const [stats] = await tx.select({
    inbound: sql<Date | null>`max(${message.occurredAt}) filter (where ${message.direction} = 'inbound')`.mapWith(message.occurredAt),
    moderated: sql<Date | null>`max(${message.occurredAt}) filter (where ${message.moderation} is not null)`.mapWith(message.occurredAt),
    newerInbound: sql<number>`count(*) filter (where ${message.direction} = 'inbound' and ${message.occurredAt} > ${m.occurredAt.toISOString()}::timestamptz)::int`,
  }).from(message).where(scope);
  const unread = m.direction === "inbound" && stats.newerInbound < thread.unreadCount;
  await tx.update(conversation).set({
    preview: recent[0]?.body.slice(0, 200) ?? (reason === "unsent" ? "Message unsent" : "Message deleted"),
    lastInboundAt: stats.inbound, moderatedAt: stats.moderated,
    unreadCount: stats.inbound ? thread.unreadCount - Number(unread) : 0,
    responseDueAt: stats.inbound ? thread.responseDueAt : null,
    messageCount: Math.max(0, thread.messageCount - 1), updatedAt: new Date(),
  }).where(eq(conversation.id, thread.id));
  return true;
}

const original = (account: string, mid: string) => and(eq(webhookReceipt.provider, "meta"),
  eq(webhookReceipt.eventId, `${account}:msg:${mid}`));

export async function deleteWorkspaceDm(workspaceId: string, messageId: string) {
  return db.transaction(async tx => {
    const [row] = await tx.select({ channelId: channel.id, account: channel.remoteId, mid: message.remoteId })
      .from(message).innerJoin(channel, eq(channel.id, message.channelId))
      .where(and(eq(message.id, messageId), eq(message.workspaceId, workspaceId), eq(channel.workspaceId, workspaceId),
        eq(channel.provider, "meta"), eq(channel.network, "instagram")));
    if (!row?.mid) return false;
    await lock(tx, row.account);
    const removed = await erase(tx, row.channelId, row.mid, "deleted");
    // A pending receipt may still need to deliver to another workspace. The worker clears it after fan-out.
    if (removed) await tx.update(webhookReceipt).set({ payload: {}, error: null })
      .where(and(original(row.account, row.mid), sql`${webhookReceipt.processedAt} is not null`));
    return removed;
  });
}

/** Called only after signature verification. Commit erasure before acknowledging the webhook. */
export async function unsendInstagramDm(account: string, mid: string) {
  await db.transaction(async tx => {
    await lock(tx, account);
    const marker = { provider: "meta" as const, channelRemoteId: account, processedAt: new Date(), payload: {}, error: null };
    await tx.insert(webhookReceipt).values({ ...marker, eventId: instagramUnsendId(account, mid) }).onConflictDoNothing();
    // Reserve the delivery ID even when the unsend arrived first. Late deliveries cannot persist a raw copy.
    await tx.insert(webhookReceipt).values({ ...marker, eventId: `${account}:msg:${mid}` })
      .onConflictDoUpdate({ target: [webhookReceipt.provider, webhookReceipt.eventId], set: marker });
    const copies = await tx.select({ id: channel.id }).from(channel).where(and(eq(channel.provider, "meta"),
      eq(channel.network, "instagram"), eq(channel.remoteId, account)));
    for (const ch of copies) await erase(tx, ch.id, mid, "unsent");
  });
}
