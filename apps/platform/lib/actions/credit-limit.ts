"use server";

/*
 * Raising this month's AI limit from wherever the limit stopped someone.
 * Billing owners raise it (it spends the organization's money); anyone else
 * asks them. Every raise and every ask is audited.
 */
import { and, count, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { auditEvent, workspace, workspaceMembership } from "@/db/schema/app";
import { member } from "@/db/schema/auth";
import { audit } from "@/lib/audit";
import { MAX_RAISE_CREDITS, raisedAiSettings } from "@/lib/ai/usage/budget";
import { aiUsageSummary } from "@/lib/ai/usage/meter";
import { canRaiseLimit, creditModeFor, overagePrice, type CreditMode, type CreditPrice } from "@/lib/billing/credit-offer";
import { entitlements } from "@/lib/billing/entitlements";
import { planByKey, plans } from "@/lib/billing/plans";
import { BILLING_UNAVAILABLE, BILLING_UNCONFIGURED, billingConfigured } from "@/lib/billing/stripe";
import { appUrl, completedCheckout, createCheckoutSession } from "@/lib/billing/subscription";
import { notify } from "@/lib/notifications";
import { requireWorkspace } from "@/lib/session";
import { formatInZone } from "@/lib/time";

const NOT_ALLOWED = "Only an organization owner or admin can raise the limit. Ask one of them.";
const ASKED = "credits.limit_requested";
const ASKS_PER_DAY = 3;

export type CreditInfo = {
  workspaceName: string;
  used: number;
  cap: number;
  included: number;
  resetsOn: string;
  mode: CreditMode;
  price: CreditPrice | null;
  canRaise: boolean;
};

async function context(workspaceId: string) {
  const ctx = await requireWorkspace(workspaceId);
  const orgId = ctx.workspace.organizationId;
  const [canRaise, ent] = await Promise.all([canRaiseLimit(orgId, ctx.session.user.id), entitlements(orgId)]);
  return { ctx, orgId, canRaise, mode: creditModeFor(ent.state, ent.active) };
}

/** Everything the "Raise this month's limit" window shows. */
export async function creditLimitInfo(input: { workspaceId: string }): Promise<CreditInfo | { error: string }> {
  const { ctx, canRaise, mode } = await context(input.workspaceId);
  const [s, price] = await Promise.all([aiUsageSummary(input.workspaceId), mode === "billed" ? overagePrice() : null]);
  return {
    workspaceName: ctx.workspace.name, used: s.budget.used, cap: s.budget.cap, included: s.budget.allowance,
    resetsOn: formatInZone(s.resetsAt, s.timezone, { dateStyle: "long" }), mode, price, canRaise,
  };
}

const raiseSchema = z.object({
  workspaceId: z.string().min(1),
  add: z.number().int().min(1).max(MAX_RAISE_CREDITS),
  keep: z.boolean(),
  checkoutSessionId: z.string().min(1).optional(),
});

async function applyRaise(workspaceId: string, add: number, keep: boolean) {
  const [ws] = await db.select({ settings: workspace.settings }).from(workspace).where(eq(workspace.id, workspaceId));
  const { month } = await aiUsageSummary(workspaceId);
  const settings = (ws?.settings ?? {}) as Record<string, unknown>;
  const ai = raisedAiSettings(settings, { add, keep, month });
  await db.update(workspace).set({ settings: { ...settings, ai } }).where(eq(workspace.id, workspaceId));
  return (await aiUsageSummary(workspaceId)).budget.cap;
}

/** Raise the limit. With no live plan, only a Checkout Stripe confirms as paid lets it through. */
export async function raiseCreditLimit(input: z.input<typeof raiseSchema>): Promise<{ ok: string; cap: number } | { error: string }> {
  const parsed = raiseSchema.safeParse(input);
  if (!parsed.success) return { error: "Pick how many credits to add." };
  const { workspaceId, add, keep, checkoutSessionId } = parsed.data;
  const { ctx, orgId, canRaise, mode } = await context(workspaceId);
  if (!canRaise) return { error: NOT_ALLOWED };
  if (mode === "needs_plan") {
    const paid = checkoutSessionId ? await completedCheckout(checkoutSessionId, orgId).catch(() => false) : false;
    if (!paid) return { error: "Start a plan first. Nothing was charged." };
  }
  const cap = await applyRaise(workspaceId, add, keep);
  await audit({ action: "ai.limit_raised", actorUserId: ctx.session.user.id, organizationId: orgId, workspaceId, targetType: "workspace", targetId: workspaceId, summary: { after: { add, keep, cap, mode } } });
  return { ok: `Limit raised to ${cap.toLocaleString("en-US")} credits.`, cap };
}

const pathSchema = z.string().regex(/^\/app\/[^/?#]+\/[^?#]*$/, "Bad return page.");
const planSchema = raiseSchema.omit({ checkoutSessionId: true }).extend({ returnPath: pathSchema });

/** Stripe Checkout that comes back to the same page, where the raise and the job finish. */
export async function startPlanForCredits(input: z.input<typeof planSchema>): Promise<{ url: string; ok?: string } | { error: string }> {
  const parsed = planSchema.safeParse(input);
  if (!parsed.success) return { error: "That page can't start a plan." };
  const { workspaceId, add, keep, returnPath } = parsed.data;
  if (!billingConfigured()) return { error: BILLING_UNCONFIGURED };
  if (!returnPath.startsWith(`/app/${workspaceId}/`)) return { error: "That page can't start a plan." };
  const { ctx, orgId, canRaise } = await context(workspaceId);
  if (!canRaise) return { error: NOT_ALLOWED };
  const plan = planByKey("workspace_monthly") ?? plans()[0];
  if (!plan) return { error: "No plan is set up yet." };
  const back = `${appUrl()}${returnPath}`;
  try {
    const url = await createCheckoutSession({
      organizationId: orgId, workspaceId, planKey: plan.key, email: ctx.session.user.email,
      returnTo: { success: `${back}?credits=${add}&keep=${keep ? 1 : 0}&session={CHECKOUT_SESSION_ID}`, cancel: `${back}?error=Checkout%20was%20cancelled.%20Nothing%20was%20charged.` },
    });
    if (!url) return { error: "Stripe didn't return a checkout link. Nothing was charged." };
    await audit({ action: "billing.checkout_started", actorUserId: ctx.session.user.id, organizationId: orgId, targetType: "organization", targetId: orgId, summary: { after: { plan: plan.key, for: "credits", add } } });
    return { url };
  } catch {
    return { error: BILLING_UNAVAILABLE };
  }
}

const askSchema = z.object({ workspaceId: z.string().min(1), needed: z.number().int().min(0).max(MAX_RAISE_CREDITS), returnPath: pathSchema });

async function askedToday(workspaceId: string, userId: string) {
  const since = new Date(Date.now() - 86_400_000);
  const [row] = await db.select({ n: count() }).from(auditEvent).where(and(eq(auditEvent.workspaceId, workspaceId), eq(auditEvent.actorUserId, userId), eq(auditEvent.action, ASKED), gt(auditEvent.createdAt, since)));
  return row?.n ?? 0;
}

/** One message to each billing owner, with a link that opens the same window. */
export async function askOwnerForCredits(input: z.input<typeof askSchema>): Promise<{ ok: string } | { error: string }> {
  const parsed = askSchema.safeParse(input);
  if (!parsed.success || !parsed.data.returnPath.startsWith(`/app/${parsed.data.workspaceId}/`)) return { error: "That request can't be sent." };
  const { workspaceId, needed, returnPath } = parsed.data;
  const { ctx, orgId } = await context(workspaceId);
  if ((await askedToday(workspaceId, ctx.session.user.id)) >= ASKS_PER_DAY) return { error: "You asked 3 times today. The owners have your message." };
  const owners = await ownersOf(orgId, workspaceId);
  if (!owners.length) return { error: "This workspace has no owner to ask." };
  const who = ctx.session.user.name || "A teammate";
  for (const userId of owners) {
    await notify({
      workspaceId, organizationId: orgId, userId, kind: "credits.requested",
      title: `${ctx.workspace.name} needs more AI credits`,
      body: needed > 0 ? `${who} needs about ${needed.toLocaleString("en-US")} more credits this month.` : `${who} asked for a higher limit this month.`,
      href: `${returnPath}?raise=credits`, email: true,
    });
  }
  await audit({ action: ASKED, actorUserId: ctx.session.user.id, organizationId: orgId, workspaceId, targetType: "workspace", targetId: workspaceId, summary: { after: { needed, owners: owners.length } } });
  return { ok: "Asked the owners. They get a message with a button to raise it." };
}

/** Billing owners who are also members of this workspace, so the notification has somewhere to land. */
async function ownersOf(organizationId: string, workspaceId: string): Promise<string[]> {
  const rows = await db.select({ userId: member.userId, role: member.role }).from(member)
    .innerJoin(workspaceMembership, and(eq(workspaceMembership.userId, member.userId), eq(workspaceMembership.workspaceId, workspaceId)))
    .where(eq(member.organizationId, organizationId));
  return rows.filter((r) => ["owner", "admin"].includes(r.role)).map((r) => r.userId);
}
