"use server";

/*
 * The face release form: its defaults, the PDF, and the email to the person.
 * Owner-only like adding a real person. Every email is audited and capped,
 * because it reaches an address outside the workspace.
 */
import { and, count, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { auditEvent, workspace } from "@/db/schema/app";
import { audit } from "@/lib/audit";
import { readBrandKit } from "@/lib/brand/read";
import { buildReleasePdf } from "@/lib/consent/release-pdf";
import { releaseFileName, releaseSchema, type ReleaseInput } from "@/lib/consent/release";
import { sendMail } from "@/lib/mail-queue";
import { requireCapability } from "@/lib/session";
import { fail, guard, type ActionState } from "@/lib/actions/content/shared";

const OWNER_ONLY = "Only an organization owner can send a release form.";
const SENT = "presenter.release_sent";
const RELEASE_EMAILS_PER_DAY = 10;

const FIELD_LABEL: Record<keyof ReleaseInput, string> = { business: "business name", person: "name", contact: "contact email", scope: "use", endsOn: "end date" };

async function owner(workspaceId: string) {
  const ctx = await requireCapability(workspaceId, "content.edit");
  return ctx.workspace.role === "owner" ? ctx : null;
}

/** Business name from Brand › Identity, else the workspace; contact is the owner's own email. */
export async function releaseDefaults(input: { workspaceId: string }): Promise<{ business: string; fromKit: boolean; contact: string } | { error: string }> {
  const ctx = await owner(input.workspaceId);
  if (!ctx) return { error: OWNER_ONLY };
  const [ws] = await db.select({ name: workspace.name, settings: workspace.settings }).from(workspace).where(eq(workspace.id, input.workspaceId));
  const legal = readBrandKit(ws?.settings ?? {})?.identity.legalName?.trim();
  return { business: legal || ws?.name || "", fromKit: Boolean(legal), contact: ctx.session.user.email };
}

async function pdfFor(release: ReleaseInput) {
  const pdf = await buildReleasePdf(release);
  return pdf.ok ? pdf : { error: `The PDF can only write Latin letters for now. Write the ${FIELD_LABEL[pdf.field]} in Latin letters.` };
}

const downloadSchema = releaseSchema.extend({ workspaceId: z.string().min(1) });

export async function releaseFormPdf(input: z.input<typeof downloadSchema>): Promise<{ base64: string; fileName: string } | { error: string }> {
  const parsed = downloadSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "That form can't be made." };
  const { workspaceId, ...release } = parsed.data;
  if (!(await owner(workspaceId))) return { error: OWNER_ONLY };
  const pdf = await pdfFor(release);
  if ("error" in pdf) return pdf;
  return { base64: Buffer.from(pdf.bytes).toString("base64"), fileName: releaseFileName(release) };
}

const emailSchema = downloadSchema.extend({ to: z.string().trim().email("Add their email address.") });

async function sentToday(workspaceId: string) {
  const since = new Date(Date.now() - 86_400_000);
  const [row] = await db.select({ n: count() }).from(auditEvent).where(and(eq(auditEvent.workspaceId, workspaceId), eq(auditEvent.action, SENT), gt(auditEvent.createdAt, since)));
  return row?.n ?? 0;
}

export async function emailReleaseForm(input: z.input<typeof emailSchema>): Promise<ActionState> {
  const parsed = emailSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "That email can't be sent.");
  const { workspaceId, to, ...release } = parsed.data;
  return guard(async () => {
    const ctx = await owner(workspaceId);
    if (!ctx) return fail(OWNER_ONLY);
    const pdf = await pdfFor(release);
    if ("error" in pdf) return fail(pdf.error);
    if ((await sentToday(workspaceId)) >= RELEASE_EMAILS_PER_DAY) return fail(`This workspace sent ${RELEASE_EMAILS_PER_DAY} release forms today. Try again tomorrow, or download the PDF.`);
    await sendMail(to, "face.release_request", { release }, { organizationId: ctx.workspace.organizationId, replyTo: ctx.session.user.email });
    await audit({ action: SENT, actorUserId: ctx.session.user.id, organizationId: ctx.workspace.organizationId, workspaceId, targetType: "presenter", summary: { note: "release form emailed", after: { to, person: release.person, scope: release.scope, endsOn: release.endsOn } } });
    return { ok: `Sent to ${to}. Replies come to you.` };
  });
}
