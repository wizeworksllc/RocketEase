"use server";

/*
 * A network's own sound library (Instagram's today), searched AS the connected
 * account — the network decides what that account may use. Free: no credits on
 * either side. Same beta gate as the licensed library.
 */
import { z } from "zod";
import { ProviderError, soundsOn, type NetworkSound } from "@rocketease/providers";
import { db } from "@/db";
import { hasFeature } from "@/lib/features";
import { getAdapter, loadCredential, toDescriptor } from "@/lib/providers";
import { hasCapability, requireWorkspace } from "@/lib/session";

const schema = z.object({ workspaceId: z.string().min(1), channelId: z.string().min(1), term: z.string().trim().max(200).optional() });

export type SoundSearchResult = { sounds: NetworkSound[] } | { error: string };

function soundError(e: unknown): string {
  if (e instanceof ProviderError && e.category === "permission") return "Instagram didn't allow the sound search. Reconnect the account in Connected accounts.";
  if (e instanceof ProviderError && e.category === "rate_limit") return "Instagram is busy. Try again in a few minutes.";
  return "Instagram's sound library didn't answer. Try again in a minute.";
}

export async function searchNetworkSounds(input: z.input<typeof schema>): Promise<SoundSearchResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "That search couldn't be read." };
  const { workspaceId, channelId, term } = parsed.data;
  const ctx = await requireWorkspace(workspaceId);
  if (!hasCapability(ctx.workspace, "content.create")) return { error: "You can't edit posts in this workspace." };
  if (!(await hasFeature(ctx.workspace.organizationId, "music.library"))) return { error: "Music isn't available for this organization yet." };
  const ch = await db.query.channel.findFirst({ where: (c, { and, eq }) => and(eq(c.id, channelId), eq(c.workspaceId, workspaceId)) });
  if (!ch) return { error: "That account isn't in this workspace." };
  if (!soundsOn(ch.network, "reel")) return { error: `${ch.name} has no sound library we can use.` };
  const conn = await db.query.providerConnection.findFirst({ where: (c, { eq }) => eq(c.id, ch.connectionId) });
  const adapter = conn ? getAdapter(conn.provider) : null;
  if (!conn || !adapter?.searchSounds) return { error: `${ch.name} has no sound library we can use.` };
  try {
    return { sounds: await adapter.searchSounds(await loadCredential(conn), toDescriptor(ch), { term }) };
  } catch (e) {
    return { error: soundError(e) };
  }
}
