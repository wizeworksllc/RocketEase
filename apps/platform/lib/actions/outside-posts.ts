"use server";
/*
 * Connected accounts › Posts made outside RocketEase: the switch, how far back
 * the first check looks, and Check now. Changing the reach-back starts the
 * look-back over; turning it off stops new finds and keeps what was found.
 */
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { channel, syncCursor } from "@/db/schema/connections";
import { audit } from "@/lib/audit";
import { AuthorizationError } from "@/lib/authz";
import { emit } from "@/lib/jobs/outbox";
import { workspacePath } from "@/lib/nav";
import { OUTSIDE_RESOURCE } from "@/lib/outside/import";
import { HORIZONS, readOutsideSettings } from "@/lib/outside/settings";
import { requireCapability } from "@/lib/session";

type ActionState = { error?: string; ok?: string };
const schema = z.object({ workspaceId: z.string().min(1), channelId: z.string().min(1), enabled: z.boolean(), horizon: z.enum(HORIZONS) });

async function guarded(fn: () => Promise<ActionState>): Promise<ActionState> {
  try { return await fn(); } catch (e) {
    if (e instanceof AuthorizationError) return { error: "Only workspace owners and admins can change this." };
    throw e;
  }
}

const findChannel = (workspaceId: string, channelId: string) => db.query.channel.findFirst({ where: (c, { and, eq }) => and(eq(c.id, channelId), eq(c.workspaceId, workspaceId)) });

const queueCheck = (ch: { id: string; organizationId: string; workspaceId: string }) =>
  emit(db, "insights.ingest", { channelId: ch.id }, { organizationId: ch.organizationId, workspaceId: ch.workspaceId, dedupeKey: `insights.ingest:outside:${ch.id}:${Date.now()}` });

export async function setOutsidePosts(input: z.infer<typeof schema>): Promise<ActionState> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "That choice is not valid." };
  const d = parsed.data;
  return guarded(async () => {
    const ctx = await requireCapability(d.workspaceId, "channels.manage");
    const ch = await findChannel(d.workspaceId, d.channelId);
    if (!ch) return { error: "Account not found." };
    const before = readOutsideSettings(ch.settings);
    const restart = d.horizon !== before.horizon || (d.enabled && !before.enabled);
    const next = { enabled: d.enabled, horizon: d.horizon, since: restart ? new Date().toISOString() : before.since };
    await db.update(channel).set({ settings: { ...ch.settings, outsidePosts: next }, updatedAt: new Date() }).where(eq(channel.id, ch.id));
    // A new reach-back is a new first check.
    if (restart) await db.delete(syncCursor).where(and(eq(syncCursor.channelId, ch.id), eq(syncCursor.resource, OUTSIDE_RESOURCE)));
    if (d.enabled && restart) await queueCheck(ch);
    await audit({ action: "channel.outside_posts", actorUserId: ctx.session.user.id, organizationId: ch.organizationId, workspaceId: d.workspaceId, targetType: "channel", targetId: ch.id, summary: { before, after: next } });
    revalidatePath(workspacePath(d.workspaceId, "accounts"));
    return { ok: d.enabled ? (restart ? "Saved. Checking now." : "Saved.") : "Turned off. Posts already found stay." };
  });
}

export async function checkOutsideNow(workspaceId: string, channelId: string): Promise<ActionState> {
  return guarded(async () => {
    await requireCapability(workspaceId, "channels.manage");
    const ch = await findChannel(workspaceId, channelId);
    if (!ch) return { error: "Account not found." };
    if (!readOutsideSettings(ch.settings).enabled) return { error: "Turn it on first." };
    await queueCheck(ch);
    return { ok: "Checking. New posts show in Posts in a minute or two." };
  });
}
