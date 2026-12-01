"use server";

/*
 * Presenter actions (M12.8). The same asymmetry as voices: a synthetic
 * presenter is an ordinary content change; a real person's likeness asserts
 * that they consented, so it is an organization-OWNER action and audited.
 */
import { randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { presenter } from "@/db/schema/ugc";
import { CONSENT_SCOPES } from "@/db/schema/voice";
import { audit } from "@/lib/audit";
import { hasFeature } from "@/lib/features";
import { createMediaJob } from "@/lib/media/jobs";
import { missingConsentFields } from "@/lib/media/voice/policy";
import { requireCapability } from "@/lib/session";
import { fail, guard, type ActionState } from "@/lib/actions/content/shared";
import { PORTRAIT_KEY_PREFIX, portraitOrigin, portraitPrompt } from "@/lib/ugc/portrait";
import { UGC_ASPECT } from "@/lib/ugc/rules";
import { validVoice } from "@/lib/ugc/voices";

const NO_ACCESS = "UGC video isn't available for this organization.";
const OWNER_ONLY = "Only an organization owner can add a real person as a presenter.";

async function gate(workspaceId: string) {
  const ctx = await requireCapability(workspaceId, "content.edit");
  return (await hasFeature(ctx.workspace.organizationId, "media.generation")) ? ctx : null;
}

const lookSchema = z.object({ workspaceId: z.string().min(1), look: z.string().trim().min(8, "Describe the person in a few words.").max(400) });

/** One still from a description. It lands in the library; a person then names it. */
export async function generatePortrait(input: z.input<typeof lookSchema>): Promise<ActionState> {
  const parsed = lookSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "That description can't be used.");
  const { workspaceId, look } = parsed.data;
  return guard(async () => {
    const ctx = await gate(workspaceId);
    if (!ctx) return fail(NO_ACCESS);
    const res = await createMediaJob({
      organizationId: ctx.workspace.organizationId,
      workspaceId,
      userId: ctx.session.user.id,
      idempotencyKey: `${PORTRAIT_KEY_PREFIX}${randomUUID()}`,
      spec: { jobKind: "scene_still", prompt: portraitPrompt(look), aspect: UGC_ASPECT, count: 1, altText: `Presenter portrait: ${look}` },
    });
    if ("error" in res) return fail(res.error);
    return { ok: "Making a portrait. It appears below in a minute or two." };
  });
}

const saveSchema = z.object({
  workspaceId: z.string().min(1),
  label: z.string().trim().min(1, "Give the presenter a name.").max(80),
  portraitAssetId: z.string().min(1),
  kind: z.enum(["synthetic", "likeness"]),
  direction: z.string().trim().max(300).optional(),
  voiceModelKey: z.string().min(1).optional(),
  vendorVoice: z.string().min(1).optional(),
  consentPersonName: z.string().trim().max(200).optional(),
  consentEvidenceAssetId: z.string().trim().max(64).optional(),
  expiresAt: z.string().trim().optional(),
  scope: z.enum(CONSENT_SCOPES).default("organic"),
});

export async function savePresenter(input: z.input<typeof saveSchema>): Promise<ActionState> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "That presenter can't be saved.");
  const d = parsed.data;
  return guard(async () => {
    const ctx = await gate(d.workspaceId);
    if (!ctx) return fail(NO_ACCESS);
    const [picture] = await db.select({ kind: asset.kind }).from(asset).where(and(eq(asset.id, d.portraitAssetId), eq(asset.workspaceId, d.workspaceId), isNull(asset.deletedAt)));
    if (picture?.kind !== "image") return fail("The presenter's photo must be a picture in this workspace's library.");
    const origin = await portraitOrigin(d.workspaceId, d.portraitAssetId);
    if (d.kind === "synthetic" && !origin.generated) return fail(`${origin.why} Add it as a real person, with their consent.`);
    if (d.kind === "likeness" && ctx.workspace.role !== "owner") return fail(OWNER_ONLY);
    const consent = await consentFor(d, ctx.session.user.id);
    if ("error" in consent) return fail(consent.error);
    const voice = validVoice(d.voiceModelKey, d.vendorVoice);

    const [row] = await db
      .insert(presenter)
      .values({
        organizationId: ctx.workspace.organizationId,
        workspaceId: d.workspaceId,
        label: d.label,
        kind: d.kind,
        portraitAssetId: d.portraitAssetId,
        direction: d.direction || null,
        voiceModelKey: voice?.modelKey ?? null,
        vendorVoice: voice?.vendorVoice ?? null,
        ...consent,
        createdByUserId: ctx.session.user.id,
      })
      .returning({ id: presenter.id });
    if (d.kind === "likeness") {
      await audit({ action: "workspace.settings", actorUserId: ctx.session.user.id, organizationId: ctx.workspace.organizationId, workspaceId: d.workspaceId, targetType: "presenter", targetId: row.id, summary: { note: "presenter:likeness", after: { label: d.label, person: d.consentPersonName, scope: d.scope, expiresAt: d.expiresAt } } });
    }
    return { ok: `“${d.label}” is ready to present.` };
  });
}

type Consent = { consentPersonName: string | null; consentEvidenceAssetId: string | null; authorisedByUserId: string | null; authorisedAt: Date | null; expiresAt: Date | null; scope: (typeof CONSENT_SCOPES)[number] };

/** All null for a synthetic presenter; complete, or refused, for a likeness. */
async function consentFor(d: z.infer<typeof saveSchema>, userId: string): Promise<Consent | { error: string }> {
  if (d.kind === "synthetic") return { consentPersonName: null, consentEvidenceAssetId: null, authorisedByUserId: null, authorisedAt: null, expiresAt: null, scope: "both" };
  const expiresAt = d.expiresAt ? new Date(d.expiresAt) : null;
  if (expiresAt && Number.isNaN(expiresAt.getTime())) return { error: "That consent end date can't be read." };
  if (d.consentEvidenceAssetId) {
    const [evidence] = await db.select({ id: asset.id }).from(asset).where(and(eq(asset.id, d.consentEvidenceAssetId), eq(asset.workspaceId, d.workspaceId)));
    if (!evidence) return { error: "The consent evidence must be a file in this workspace's library." };
  }
  const c: Consent = { consentPersonName: d.consentPersonName || null, consentEvidenceAssetId: d.consentEvidenceAssetId || null, authorisedByUserId: userId, authorisedAt: new Date(), expiresAt, scope: d.scope };
  const missing = missingConsentFields({ ...c, kind: "likeness", label: d.label, revokedAt: null });
  return missing.length ? { error: `A real person needs a complete consent record. Still missing: ${missing.join(", ")}.` } : c;
}

const revokeSchema = z.object({ workspaceId: z.string().min(1), presenterId: z.string().min(1), reason: z.string().trim().max(300).default("") });

/** Retiring is a record, never a delete. Videos already made keep their history. */
export async function revokePresenter(input: z.input<typeof revokeSchema>): Promise<ActionState> {
  const parsed = revokeSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid request");
  const { workspaceId, presenterId, reason } = parsed.data;
  return guard(async () => {
    const ctx = await gate(workspaceId);
    if (!ctx) return fail(NO_ACCESS);
    const [row] = await db.select().from(presenter).where(and(eq(presenter.id, presenterId), eq(presenter.workspaceId, workspaceId)));
    if (!row) return fail("That presenter isn't in this workspace.");
    if (row.kind === "likeness" && ctx.workspace.role !== "owner") return fail("Only an organization owner can withdraw consent.");
    await db.update(presenter).set({ revokedAt: new Date(), revokedReason: reason || null, updatedAt: new Date() }).where(eq(presenter.id, row.id));
    await audit({ action: "workspace.settings", actorUserId: ctx.session.user.id, organizationId: ctx.workspace.organizationId, workspaceId, targetType: "presenter", targetId: row.id, summary: { note: "presenter:withdrawn", before: { label: row.label }, after: { reason: reason || null } } });
    return { ok: `“${row.label}” can't present again.` };
  });
}
