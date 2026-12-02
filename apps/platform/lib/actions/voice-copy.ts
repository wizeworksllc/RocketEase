"use server";

/*
 * Copy a real person's voice (Make with AI › Person talking › Add a voice).
 *
 * Owner-only and audited, like adding a real face: it asserts that a named
 * person agreed. The voice row holds the consent BEFORE the copy is made, and
 * the copy job runs through createMediaJob like every other spend.
 */
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { voice } from "@/db/schema/voice";
import { audit } from "@/lib/audit";
import { hasFeature } from "@/lib/features";
import { createMediaJob, previewJob } from "@/lib/media/jobs";
import { checkSample, consentFromFace, consentFromRelease } from "@/lib/media/voice/copy-consent";
import { lineView, voiceCopyView, type LineView, type VoiceCopyView } from "@/lib/media/voice/copy-view";
import { requireWorkspace } from "@/lib/session";
import { fail, guard, type ActionState } from "@/lib/actions/content/shared";

const OWNER_ONLY = "Only a workspace owner can copy a real person's voice, because it records that they agreed.";

const startSchema = z.object({
  workspaceId: z.string().min(1),
  sampleAssetId: z.string().min(1),
  presenterId: z.string().min(1).optional(),
  person: z.string().trim().max(200).default(""),
  releaseAssetId: z.string().default(""),
  until: z.string().default(""),
  scope: z.enum(["organic", "both"]).default("both"),
  agreed: z.literal(true, { error: "Tick the box to confirm they agreed." }),
});

async function ownerOf(workspaceId: string) {
  const ctx = await requireWorkspace(workspaceId);
  if (ctx.workspace.role !== "owner") return { error: OWNER_ONLY };
  if (!(await hasFeature(ctx.workspace.organizationId, "media.generation"))) return { error: "AI media isn't turned on for this organization." };
  return ctx;
}

export async function startVoiceCopy(input: z.input<typeof startSchema>): Promise<ActionState & { voiceId?: string }> {
  const parsed = startSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "That voice can't be made.");
  const d = parsed.data;
  return guard(async () => {
    const ctx = await ownerOf(d.workspaceId);
    if ("error" in ctx) return fail(ctx.error);
    const consent = d.presenterId ? await consentFromFace(d.workspaceId, d.presenterId) : await consentFromRelease(d.workspaceId, { person: d.person, releaseAssetId: d.releaseAssetId, until: d.until, scope: d.scope });
    if ("error" in consent) return fail(consent.error);
    const bad = await checkSample(d.workspaceId, d.sampleAssetId);
    if (bad) return fail(bad.error);
    const route = previewJob({ jobKind: "voice_clone", prompt: "" });
    if ("error" in route) return fail("Voice copies aren't available right now.");

    const userId = ctx.session.user.id;
    const [row] = await db.insert(voice).values({
      organizationId: ctx.workspace.organizationId, workspaceId: d.workspaceId, kind: "cloned", adapter: route.model.adapter,
      ...consent, sampleAssetId: d.sampleAssetId, authorisedByUserId: userId, authorisedAt: new Date(), createdByUserId: userId,
    }).returning({ id: voice.id });

    const job = await createMediaJob({
      organizationId: ctx.workspace.organizationId, workspaceId: d.workspaceId, userId,
      spec: { jobKind: "voice_clone", prompt: "", voiceId: row.id, references: [{ assetId: d.sampleAssetId, role: "speech" }] },
      idempotencyKey: `voice_clone_${row.id}`,
    });
    // Nothing was spent, so nothing half-made is kept.
    if ("error" in job) { await db.delete(voice).where(eq(voice.id, row.id)); return fail(job.error); }
    await db.update(voice).set({ cloneJobId: job.mediaJobId }).where(eq(voice.id, row.id));
    await audit({
      action: "workspace.settings", actorUserId: userId, organizationId: ctx.workspace.organizationId, workspaceId: d.workspaceId,
      targetType: "voice", targetId: row.id,
      summary: { note: "voice:copied", after: { person: consent.consentPersonName, scope: consent.scope, expiresAt: consent.expiresAt.toISOString(), face: consent.presenterId } },
    });
    return { ok: `Making ${consent.label}'s voice.`, voiceId: row.id };
  });
}

/** What the dialog shows while the copy and its first line are made. */
export async function readVoiceCopy(input: { workspaceId: string; voiceId: string }): Promise<VoiceCopyView | null> {
  await requireWorkspace(input.workspaceId);
  return voiceCopyView(input.workspaceId, input.voiceId);
}

const saySchema = z.object({ workspaceId: z.string().min(1), voiceId: z.string().min(1), text: z.string().trim().min(1, "Type a line first.").max(300) });

/** "Try your own line": an ordinary, metered voice-over in the copied voice. */
export async function sayWithVoice(input: z.input<typeof saySchema>): Promise<ActionState & { mediaJobId?: string }> {
  const parsed = saySchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "That line can't be said.");
  const d = parsed.data;
  return guard(async () => {
    const ctx = await requireWorkspace(d.workspaceId);
    const [v] = await db.select({ id: voice.id }).from(voice).where(and(eq(voice.id, d.voiceId), eq(voice.workspaceId, d.workspaceId)));
    if (!v) return fail("That voice isn't in this workspace.");
    const job = await createMediaJob({ organizationId: ctx.workspace.organizationId, workspaceId: d.workspaceId, userId: ctx.session.user.id, spec: { jobKind: "voiceover", prompt: d.text, voiceId: v.id } });
    return "error" in job ? fail(job.error) : { ok: "Making the line.", mediaJobId: job.mediaJobId };
  });
}

/** One spoken line, for the player under "Try your own line". */
export async function readLine(input: { workspaceId: string; mediaJobId: string }): Promise<LineView | null> {
  await requireWorkspace(input.workspaceId);
  return lineView(input.workspaceId, input.mediaJobId);
}
