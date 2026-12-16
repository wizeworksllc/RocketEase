/*
 * A second sign-in for an account that is already connected (TikTok Business adds comments and
 * daily insights). The grant joins the connection's sealed credential, and nothing is stored until
 * the network says the SAME account signed in: TikTok gives each app its own open_id, so the two
 * sign-ins are matched by username (or display name when TikTok gives no username).
 */
import { eq } from "drizzle-orm";
import type { Credential, LinkedGrant } from "@rocketease/providers";
import { db } from "@/db";
import { channel, providerConnection } from "@/db/schema/connections";
import { getAdapter, loadCredential, sealCredential } from "@/lib/providers";
import { matchingChannels, type AccountIdentity } from "./identity";

export type AttachResult = { channelIds: string[] } | { error: "reconnect_mismatch" | "linked_identity" };

/** Store the grant on the connection and re-derive the matching channels' capabilities. */
export async function attachLinkedGrant(input: { connectionId: string; workspaceId: string; grant: LinkedGrant; identity: AccountIdentity }): Promise<AttachResult> {
  const conn = await db.query.providerConnection.findFirst({ where: (c, { eq }) => eq(c.id, input.connectionId) });
  if (!conn || conn.workspaceId !== input.workspaceId) return { error: "reconnect_mismatch" };
  const live = (await db.select().from(channel).where(eq(channel.connectionId, conn.id))).filter((c) => c.status !== "disconnected");
  const hits = matchingChannels(input.identity, live);
  if (!hits.length) return { error: "linked_identity" };

  // loadCredential renews the first sign-in if needed, so describeChannel can call the network.
  const cred: Credential = { ...(await loadCredential(conn)), linked: input.grant };
  const adapter = getAdapter(conn.provider);
  const described = await Promise.all(hits.map((ch) => adapter.describeChannel(cred, ch.remoteId, ch.kind)));
  await db.transaction(async (tx) => {
    await tx.update(providerConnection).set({ secret: sealCredential(conn.id, cred), updatedAt: new Date() }).where(eq(providerConnection.id, conn.id));
    for (const [i, ch] of hits.entries()) await tx.update(channel).set({ capabilities: described[i].capabilities, updatedAt: new Date() }).where(eq(channel.id, ch.id));
  });
  return { channelIds: hits.map((h) => h.id) };
}
