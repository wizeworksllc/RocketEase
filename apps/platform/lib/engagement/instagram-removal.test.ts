import { createHmac, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { expect, it, vi } from "vitest";
import type { InboxItem } from "@rocketease/providers";

vi.mock("@/lib/providers", async () => {
  const { createMetaProvider } = await import("@rocketease/providers/meta");
  return { isProviderKey: (k: string) => k === "meta", getAdapter: () => createMetaProvider({ clientId: "test", clientSecret: "fixture" }) };
});
vi.mock("@/lib/jobs/boss", () => ({ enqueue: vi.fn() }));

// Run only in a migrated disposable PostgreSQL database dedicated to these tests.
it.skipIf(process.env.INSTAGRAM_TEST_DB !== "1")("keeps removals scoped and irreversible across polls, concurrent receipts and replay", async () => {
  const url = new URL(process.env.DATABASE_URL!);
  expect(url.hostname).toBe("127.0.0.1");
  expect(url.pathname).toBe("/instagram_test");
  const { db } = await import("@/db");
  const { organization } = await import("@/db/schema/auth");
  const { workspace } = await import("@/db/schema/app");
  const { channel, providerConnection, webhookReceipt } = await import("@/db/schema/connections");
  const { message, conversation } = await import("@/db/schema/engagement");
  const { ingestItems } = await import("./ingest");
  const { deleteWorkspaceDm, unsendInstagramDm } = await import("./instagram-removal");
  const account = randomUUID();
  const makeChannel = async (id: string) => {
    await db.insert(organization).values({ id, slug: id, name: "Fixture", createdAt: new Date() });
    await db.insert(workspace).values({ id, slug: id, name: "Test", organizationId: id });
    const scope = { id, workspaceId: id, organizationId: id, provider: "meta" as const };
    await db.insert(providerConnection).values({ ...scope, providerUserId: "test", secret: { v: 1, keyId: "", tag: "", iv: "", ct: "" } });
    const [ch] = await db.insert(channel).values({ ...scope, connectionId: id, network: "instagram", kind: "instagram_business",
      name: "Test", remoteId: account, capabilities: {} as typeof channel.$inferSelect.capabilities }).returning();
    return ch;
  };
  const a = await makeChannel(randomUUID()), b = await makeChannel(randomUUID());
  const dm: InboxItem = { remoteId: "m", threadRemoteId: "t", direction: "inbound", kind: "message", text: "private",
    author: { remoteId: "sender", name: "Sender" }, attachments: [{ url: "https://example.test/x", mimeType: "image/png" }], occurredAt: "2026-01-01T00:00:00Z" };
  const read = (id: string) => db.query.message.findFirst({ where: eq(message.channelId, id) });
  await db.insert(webhookReceipt).values({ provider: "meta", eventId: account + ":msg:m", channelRemoteId: account, payload: dm, processedAt: new Date() });
  await ingestItems(a, [dm]);
  await ingestItems(b, [dm]);
  const id = (await read(a.id))!.id;
  expect(await deleteWorkspaceDm(b.id, id)).toBe(false);
  expect(await deleteWorkspaceDm(a.id, id)).toBe(true);
  expect(await deleteWorkspaceDm(a.id, id)).toBe(false);
  expect(await ingestItems(a, [dm])).toBe(0);
  expect(await read(a.id)).toMatchObject({ body: "", attachments: [], removal: "deleted" });
  expect((await read(b.id))?.body).toBe("private");
  await db.update(channel).set({status:"disconnected"}).where(eq(channel.id,b.id));
  const { POST } = await import("@/app/api/webhooks/[provider]/route");
  async function receive(key: string, deleted: boolean) {
    const body = JSON.stringify({ object: "instagram", entry: [{ id: account, time: 1700000000, messaging: [
      { sender: { id: "sender" }, message: { mid: "m", is_deleted: deleted, text: "private" } },
    ] }] });
    const signature = "sha256=" + createHmac("sha256", key).update(body).digest("hex");
    return POST(new Request("http://localhost/api/webhooks/meta", { method: "POST", body, headers: { "x-hub-signature-256": signature } }),
      { params: Promise.resolve({ provider: "meta" }) });
  }
  expect((await receive("wrong", true)).status).toBe(401);
  expect((await read(b.id))?.body).toBe("private");
  expect((await receive("fixture", true)).status).toBe(200);
  expect((await receive("fixture", true)).status).toBe(200);
  expect(await (await receive("fixture", false)).json()).toMatchObject({ queued: 0 });
  expect(await read(b.id)).toMatchObject({ body: "", attachments: [], removal: "unsent" });
  const thread = await db.query.conversation.findFirst({ where: eq(conversation.channelId, b.id) });
  expect(thread).toMatchObject({ preview: "Message unsent", unreadCount: 0, messageCount: 0, lastInboundAt: null });
  await unsendInstagramDm(account, "early");
  expect(await ingestItems(a, [{...dm, remoteId: "early"}])).toBe(0);
  await Promise.all([ingestItems(a, [{...dm, remoteId: "race"}]), unsendInstagramDm(account, "race")]);
  expect(await ingestItems(a, [{...dm, remoteId: "race"}])).toBe(0);
  const copies = await db.select().from(message).where(eq(message.channelId, a.id));
  expect(copies.every(m => m.body === "" && m.attachments.length === 0)).toBe(true);
  const old = { ...dm, remoteId: "retained", text: "remaining", occurredAt: "2026-01-02T00:00:00Z" };
  await ingestItems(a, [old, { ...dm, remoteId: "new", occurredAt: "2026-01-03T00:00:00Z" }]);
  await unsendInstagramDm(account, "new");
  const retained = await db.query.conversation.findFirst({ where: eq(conversation.channelId, a.id) });
  expect(retained).toMatchObject({ preview: "remaining", messageCount: 1, unreadCount: 1, lastInboundAt: new Date(old.occurredAt) });
  const receipts = await db.select().from(webhookReceipt).where(eq(webhookReceipt.channelRemoteId, account));
  expect(receipts.every(r => JSON.stringify(r.payload) === "{}")).toBe(true);
}, 30000);
