"use server";

import { fetchTikTokCreatorInfo, ProviderError, type TikTokCreatorInfo } from "@rocketease/providers";
import { db } from "@/db";
import { loadCredential } from "@/lib/providers";
import { requireCapability } from "@/lib/session";

export type CreatorInfoResult = { info: TikTokCreatorInfo; audited: boolean } | { error: string };

/*
 * TikTok's guidelines: read creator_info fresh whenever the post screen opens, and
 * stop the post when TikTok says this creator cannot post right now.
 */
export async function tiktokCreatorInfo(workspaceId: string, channelId: string): Promise<CreatorInfoResult> {
  await requireCapability(workspaceId, "content.edit");
  const ch = await db.query.channel.findFirst({ where: (c, { and, eq }) => and(eq(c.id, channelId), eq(c.workspaceId, workspaceId), eq(c.network, "tiktok")) });
  if (!ch?.connectionId) return { error: "This TikTok account is not connected to this workspace." };
  const conn = await db.query.providerConnection.findFirst({ where: (c, { eq }) => eq(c.id, ch.connectionId!) });
  if (!conn || conn.status !== "active") return { error: "This TikTok connection needs to be reconnected in Connected accounts." };
  try {
    const info = await fetchTikTokCreatorInfo(await loadCredential(conn));
    return { info, audited: (process.env.TIKTOK_APP_AUDITED ?? "").trim() === "1" };
  } catch (e) {
    return { error: e instanceof ProviderError ? e.message : "TikTok did not answer. Try again in a moment." };
  }
}
