/*
 * One account, a new id. TikTok gives each app its own open_id, so after a change of app
 * (sandbox to live, 2026-12-22) a reconnect returns an id we have never seen.
 * The username decides; without one the reconnect is refused, never guessed.
 */
import { and, eq, ne } from "drizzle-orm";
import type { ChannelDescriptor, Credential, ProviderKey } from "@rocketease/providers";
import { db } from "@/db";
import { channel, type Channel, type ProviderConnection } from "@/db/schema/connections";
import { getAdapter } from "@/lib/providers";
import { matchingChannels } from "./identity";

const PER_APP_IDS: readonly ProviderKey[] = ["tiktok"];

export type MovedChannel = { channelId: string; remoteId: string };

/** The one live channel that `offered` is under a new id; null when none or more than one fits. */
export function movedChannel(offered: Pick<ChannelDescriptor, "remoteId" | "handle">[], live: Pick<Channel, "id" | "handle" | "name">[]): MovedChannel | null {
  if (offered.length !== 1 || !offered[0].handle) return null;
  const hits = matchingChannels({ username: offered[0].handle }, live);
  return hits.length === 1 ? { channelId: hits[0].id, remoteId: offered[0].remoteId } : null;
}

/** Ask the network who signed in, and find that account on the connection being reconnected. */
export async function findMovedChannel(conn: ProviderConnection, cred: Credential): Promise<MovedChannel | null> {
  if (!PER_APP_IDS.includes(conn.provider)) return null;
  const live = await db.select().from(channel).where(and(eq(channel.connectionId, conn.id), ne(channel.status, "disconnected")));
  const moved = movedChannel(await getAdapter(conn.provider).listChannels(cred), live);
  if (!moved) return null;
  // The new id may already be its own row here; two rows cannot share it.
  const taken = await db.query.channel.findFirst({ where: (c, { and, eq }) => and(eq(c.workspaceId, conn.workspaceId), eq(c.provider, conn.provider), eq(c.remoteId, moved.remoteId)) });
  return taken ? null : moved;
}
