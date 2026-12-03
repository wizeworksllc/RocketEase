"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { emit } from "@/lib/jobs/outbox";
import { requireCapability } from "@/lib/session";
import { workspacePath } from "@/lib/nav";
import { fail, guard, type ActionState } from "./content/shared";
import { db } from "@/db";
import { WORKSPACE_ROLES, workspaceInvitation, workspaceMembership } from "@/db/schema/app";
import { approvalRequest } from "@/db/schema/approvals";
import { user } from "@/db/schema/auth";
import { roleLabel } from "@/lib/role-label";

export type { ActionState };

const inviteSchema = z.object({
  workspaceId: z.string().min(1),
  email: z.string().trim().email("Enter a valid email"),
  role: z.enum(WORKSPACE_ROLES),
});

const appUrl = () => process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:5001";

type InviteCtx = Awaited<ReturnType<typeof requireCapability>>;
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** The invite email, through the outbox so it only sends if the row commits. */
async function queueInviteMail(tx: Tx, ctx: InviteCtx, workspaceId: string, to: string, role: string, token: string) {
  const org = ctx.workspace.organizationId;
  const data = { inviterName: ctx.session.user.name, organizationName: ctx.workspace.organizationName, workspaceName: ctx.workspace.name, role, url: `${appUrl()}/invite/${token}` };
  await emit(tx, "mail.send", { to, template: "org.invite", data, organizationId: org }, { organizationId: org, workspaceId });
}

/** Supersede any pending invite for the address, write the new one, queue the email. True when one was superseded. */
async function writeInvitation(ctx: InviteCtx, workspaceId: string, lower: string, role: (typeof WORKSPACE_ROLES)[number]): Promise<boolean> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 48 * 3_600_000);

  return db.transaction(async (tx) => {
    // Supersede any pending invitation for the same address + workspace.
    const superseded = await tx
      .update(workspaceInvitation)
      .set({ status: "revoked" })
      .where(
        and(
          eq(workspaceInvitation.workspaceId, workspaceId),
          eq(workspaceInvitation.email, lower),
          eq(workspaceInvitation.status, "pending"),
        ),
      )
      .returning({ id: workspaceInvitation.id });
    const [inv] = await tx
      .insert(workspaceInvitation)
      .values({
        organizationId: ctx.workspace.organizationId,
        workspaceId,
        email: lower,
        role,
        token,
        invitedByUserId: ctx.session.user.id,
        expiresAt,
      })
      .returning();
    await queueInviteMail(tx, ctx, workspaceId, lower, role, token);
    await audit({
      action: "membership.invite",
      actorUserId: ctx.session.user.id,
      organizationId: ctx.workspace.organizationId,
      workspaceId,
      targetType: "workspace_invitation",
      targetId: inv.id,
      summary: { after: { email: lower, role } },
    });
    return superseded.length > 0;
  });
}

/** Invite someone to a workspace with a role. Owners/admins only (or managers with the grant). */
export async function inviteMember(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = inviteSchema.safeParse({
    workspaceId: formData.get("workspaceId"),
    email: formData.get("email"),
    role: formData.get("role"),
  });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the form");
  const { workspaceId, email, role } = parsed.data;

  return guard(async () => {
    const ctx = await requireCapability(workspaceId, "workspace.members");
    // Only owners may mint owners; admins may not escalate above themselves.
    if (role === "owner" && ctx.workspace.role !== "owner") return fail("Only an owner can invite another owner.");

    const lower = email.toLowerCase();

    const resent = await writeInvitation(ctx, workspaceId, lower, role);

    revalidatePath(workspacePath(workspaceId, "team"));
    return { ok: resent ? `New invitation sent to ${lower}. The earlier link no longer works.` : `Invitation sent to ${lower}.` };
  });
}

export async function revokeInvitation(workspaceId: string, invitationId: string): Promise<ActionState> {
  return guard(async () => {
    const ctx = await requireCapability(workspaceId, "workspace.members");
    await db
      .update(workspaceInvitation)
      .set({ status: "revoked" })
      .where(and(eq(workspaceInvitation.id, invitationId), eq(workspaceInvitation.workspaceId, workspaceId)));
    await audit({
      action: "membership.invite_revoke",
      actorUserId: ctx.session.user.id,
      organizationId: ctx.workspace.organizationId,
      workspaceId,
      targetType: "workspace_invitation",
      targetId: invitationId,
    });
    revalidatePath(workspacePath(workspaceId, "team"));
    return { ok: "Invitation revoked." };
  });
}

const roleSchema = z.object({ workspaceId: z.string(), membershipId: z.string(), role: z.enum(WORKSPACE_ROLES) });

export async function updateMemberRole(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = roleSchema.safeParse({
    workspaceId: formData.get("workspaceId"),
    membershipId: formData.get("membershipId"),
    role: formData.get("role"),
  });
  if (!parsed.success) return fail("Invalid role change");
  const { workspaceId, membershipId, role } = parsed.data;

  return guard(async () => {
    const ctx = await requireCapability(workspaceId, "workspace.members");
    const target = await db.query.workspaceMembership.findFirst({
      where: (m, { and, eq }) => and(eq(m.id, membershipId), eq(m.workspaceId, workspaceId)),
    });
    if (!target) return fail("Member not found.");
    if (target.userId === ctx.session.user.id) return fail("You can't change your own role.");
    if ((target.role === "owner" || role === "owner") && ctx.workspace.role !== "owner")
      return fail("Only an owner can change owner roles.");

    await db.update(workspaceMembership).set({ role }).where(eq(workspaceMembership.id, membershipId));
    await audit({
      action: "membership.role_change",
      actorUserId: ctx.session.user.id,
      organizationId: ctx.workspace.organizationId,
      workspaceId,
      targetType: "workspace_membership",
      targetId: membershipId,
      summary: { before: { role: target.role }, after: { role } },
    });
    revalidatePath(workspacePath(workspaceId, "team"));
    return { ok: "Role updated." };
  });
}

export async function removeMember(workspaceId: string, membershipId: string): Promise<ActionState> {
  return guard(async () => {
    const ctx = await requireCapability(workspaceId, "workspace.members");
    const target = await db.query.workspaceMembership.findFirst({
      where: (m, { and, eq }) => and(eq(m.id, membershipId), eq(m.workspaceId, workspaceId)),
    });
    if (!target) return fail("Member not found.");
    if (target.userId === ctx.session.user.id) return fail("You can't remove yourself. Transfer ownership first.");
    if (target.role === "owner" && ctx.workspace.role !== "owner") return fail("Only an owner can remove an owner.");

    const [who] = await db.select({ name: user.name, email: user.email }).from(user).where(eq(user.id, target.userId));
    // A review assigned to someone who left would wait forever; hand it back to the policy's approvers.
    const released = await db.transaction(async (tx) => {
      await tx.delete(workspaceMembership).where(eq(workspaceMembership.id, membershipId));
      return tx.update(approvalRequest).set({ assigneeUserId: null }).where(and(eq(approvalRequest.workspaceId, workspaceId), eq(approvalRequest.state, "pending"), eq(approvalRequest.assigneeUserId, target.userId))).returning({ id: approvalRequest.id });
    });
    await audit({
      action: "membership.remove",
      actorUserId: ctx.session.user.id,
      organizationId: ctx.workspace.organizationId,
      workspaceId,
      targetType: "workspace_membership",
      targetId: membershipId,
      summary: { before: { userId: target.userId, role: target.role }, note: `${who?.name || who?.email || "A member"} (${roleLabel(target.role)})${released.length ? `; ${released.length} assigned review(s) returned to the approvers` : ""}` },
    });
    revalidatePath(workspacePath(workspaceId, "team"));
    const n = released.length;
    return { ok: n ? `Member removed. ${n} review${n === 1 ? "" : "s"} assigned to them now go${n === 1 ? "es" : ""} to the approvers.` : "Member removed." };
  });
}
