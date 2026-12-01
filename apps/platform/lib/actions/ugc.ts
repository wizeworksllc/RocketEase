"use server";

/*
 * UGC video actions (M12.8). Beta-gated: outside media.generation the feature
 * is absent, and every action says so rather than half-working.
 *
 * Nothing here spends. "Make video" checks what it can up front (script,
 * presenter consent, voice) and queues ugc.advance; every spend happens in
 * the worker through createMediaJob, where the ceiling and the consent are
 * checked again for each take.
 */
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { ugcVideo } from "@/db/schema/ugc";
import { audit } from "@/lib/audit";
import { hasFeature } from "@/lib/features";
import { emit } from "@/lib/jobs/outbox";
import { requireCapability } from "@/lib/session";
import { fail, guard, type ActionState } from "@/lib/actions/content/shared";
import { checkPresenter, listPresenters } from "@/lib/ugc/presenters";
import { MAX_LINE_CHARS, MAX_LINES, scriptIssues } from "@/lib/ugc/rules";
import { defaultVoice, validVoice } from "@/lib/ugc/voices";

const NO_ACCESS = "UGC video isn't available for this organization.";

async function gate(workspaceId: string) {
  const ctx = await requireCapability(workspaceId, "content.edit");
  return (await hasFeature(ctx.workspace.organizationId, "media.generation")) ? ctx : null;
}

const base = z.object({ workspaceId: z.string().min(1), ugcId: z.string().min(1) });
const lineSchema = z.object({
  id: z.string().trim().min(1).max(40),
  speaker: z.enum(["presenter", "cutaway"]),
  text: z.string().max(MAX_LINE_CHARS),
  cutawayAssetId: z.string().trim().min(1).max(64).optional(),
});
const saveSchema = base.extend({
  title: z.string().trim().min(1).max(120),
  presenterId: z.string().min(1).nullable(),
  voiceModelKey: z.string().min(1).nullable(),
  vendorVoice: z.string().min(1).nullable(),
  usage: z.enum(["organic", "paid"]),
  lines: z.array(lineSchema).max(MAX_LINES),
});

/** The row, in this workspace, or null. */
const load = async (workspaceId: string, id: string) =>
  (await db.select().from(ugcVideo).where(and(eq(ugcVideo.id, id), eq(ugcVideo.workspaceId, workspaceId))))[0] ?? null;

export async function createUgcVideo(input: { workspaceId: string }): Promise<ActionState & { ugcId?: string }> {
  return guard(async () => {
    const ctx = await gate(input.workspaceId);
    if (!ctx) return fail(NO_ACCESS);
    const face = (await listPresenters(input.workspaceId)).find((p) => !p.revokedAt);
    const voice = validVoice(face?.voiceModelKey, face?.vendorVoice) ?? defaultVoice();
    const [row] = await db
      .insert(ugcVideo)
      .values({
        organizationId: ctx.workspace.organizationId,
        workspaceId: input.workspaceId,
        presenterId: face?.id ?? null,
        voiceModelKey: voice?.modelKey ?? null,
        vendorVoice: voice?.vendorVoice ?? null,
        createdByUserId: ctx.session.user.id,
      })
      .returning({ id: ugcVideo.id });
    return { ok: "New UGC video.", ugcId: row.id };
  });
}

export async function saveUgcVideo(input: z.input<typeof saveSchema>): Promise<ActionState> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "That script can't be saved.");
  const d = parsed.data;
  return guard(async () => {
    if (!(await gate(d.workspaceId))) return fail(NO_ACCESS);
    const row = await load(d.workspaceId, d.ugcId);
    if (!row) return fail("That video no longer exists.");
    if (row.state === "rendering") return fail("This video is being made. Stop it first to change the script.");
    if (d.voiceModelKey && !validVoice(d.voiceModelKey, d.vendorVoice)) return fail("That voice isn't available.");
    await db
      .update(ugcVideo)
      .set({ title: d.title, presenterId: d.presenterId, voiceModelKey: d.voiceModelKey, vendorVoice: d.vendorVoice, usage: d.usage, lines: d.lines, updatedAt: new Date() })
      .where(eq(ugcVideo.id, row.id));
    return { ok: "Saved." };
  });
}

/** Queue the takes. Refuses here everything that would only fail later. */
export async function makeUgcVideo(input: z.input<typeof base>): Promise<ActionState> {
  const parsed = base.safeParse(input);
  if (!parsed.success) return fail("Invalid request");
  const { workspaceId, ugcId } = parsed.data;
  return guard(async () => {
    const ctx = await gate(workspaceId);
    if (!ctx) return fail(NO_ACCESS);
    const row = await load(workspaceId, ugcId);
    if (!row) return fail("That video no longer exists.");
    if (row.state === "rendering") return fail("This video is already being made.");
    const issue = scriptIssues(row.lines)[0];
    if (issue) return fail(issue);
    if (!row.presenterId) return fail("Pick a presenter first.");
    const face = await checkPresenter(workspaceId, row.presenterId, row.usage);
    if ("error" in face) return fail(face.error);
    if (!validVoice(row.voiceModelKey, row.vendorVoice)) return fail("Pick a voice first.");

    const now = new Date();
    await db.transaction(async (tx) => {
      await tx.update(ugcVideo).set({ state: "rendering", error: null, renderStartedAt: now, renderedByUserId: ctx.session.user.id, updatedAt: now }).where(eq(ugcVideo.id, row.id));
      await emit(tx, "ugc.advance", { ugcId: row.id }, { organizationId: row.organizationId, workspaceId, dedupeKey: `ugc.advance:${row.id}` });
    });
    await audit({
      action: "media.generate",
      actorUserId: ctx.session.user.id,
      organizationId: row.organizationId,
      workspaceId,
      targetType: "ugc_video",
      targetId: row.id,
      summary: { note: "ugc:make", after: { lines: row.lines.length, presenter: face.presenter.label, kind: face.presenter.kind, usage: row.usage } },
    });
    return { ok: "Making your video. Lines that have not changed are reused." };
  });
}

/** Stops further spend. Takes already started finish and are kept for next time. */
export async function stopUgcVideo(input: z.input<typeof base>): Promise<ActionState> {
  const parsed = base.safeParse(input);
  if (!parsed.success) return fail("Invalid request");
  return guard(async () => {
    if (!(await gate(parsed.data.workspaceId))) return fail(NO_ACCESS);
    const row = await load(parsed.data.workspaceId, parsed.data.ugcId);
    if (!row || row.state !== "rendering") return fail("This video isn't being made.");
    await db.update(ugcVideo).set({ state: "draft", updatedAt: new Date() }).where(eq(ugcVideo.id, row.id));
    return { ok: "Stopped. Takes already started will finish and be reused." };
  });
}
