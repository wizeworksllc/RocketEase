/*
 * Double opt-in and opt-out for external report recipients. Public paths: no
 * session, so the signed token is the only proof. Opening a link changes
 * nothing; only the button does, because mail scanners open links too.
 */
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { externalRecipient, type ExternalRecipient } from "@/db/schema/analytics";
import { audit } from "@/lib/audit";
import { hashToken, isWellFormedToken, readStopToken, truncateVisitor } from "./share";

type Named = { email: string; workspaceName: string };
export type ConfirmState = ({ status: "pending" | "confirmed" } & Named) | { status: "invalid" | "expired" };
export type StopState = ({ status: "receiving" | "stopped" } & Named) | { status: "invalid" };
type Visitor = { ip: string | null; userAgent: string | null };

async function named(row: ExternalRecipient): Promise<Named> {
  const ws = await db.query.workspace.findFirst({ where: (w, { eq }) => eq(w.id, row.workspaceId) });
  return { email: row.email, workspaceName: ws?.name ?? "your workspace" };
}

async function byConfirmToken(token: string) {
  if (!isWellFormedToken(token)) return null;
  return (await db.query.externalRecipient.findFirst({ where: (r, { eq }) => eq(r.verificationTokenHash, hashToken(token)) })) ?? null;
}

/** What the confirm link would do, without doing it. A second visit reads "confirmed", never "invalid". */
export async function lookupConfirmation(token: string): Promise<ConfirmState> {
  const row = await byConfirmToken(token);
  if (!row) return { status: "invalid" };
  if (row.status === "verified" && !row.unsubscribedAt) return { status: "confirmed", ...(await named(row)) };
  if (row.verificationExpiresAt && row.verificationExpiresAt.getTime() < Date.now()) return { status: "expired" };
  return { status: "pending", ...(await named(row)) };
}

/** The "Yes, send me these reports" button. The token stays, so the link keeps answering "confirmed". */
export async function confirmExternalRecipient(token: string, visitor: Visitor): Promise<ConfirmState> {
  const state = await lookupConfirmation(token);
  const row = state.status === "pending" ? await byConfirmToken(token) : null;
  if (!row) return state;
  const seen = truncateVisitor(visitor.ip, visitor.userAgent);
  await db
    .update(externalRecipient)
    .set({ status: "verified", verifiedAt: new Date(), verifiedFrom: `${seen.ip ?? "unknown"} · ${seen.userAgent ?? "unknown"}`, unsubscribedAt: null })
    .where(eq(externalRecipient.id, row.id));
  await audit({ action: "report.recipient_verified", organizationId: row.organizationId, workspaceId: row.workspaceId, targetType: "external_recipient", targetId: row.email, summary: { after: { from: seen.ip, userAgent: seen.userAgent } } });
  return { status: "confirmed", ...(await named(row)) };
}

async function byStopToken(token: string) {
  const id = readStopToken(token);
  return id ? ((await db.query.externalRecipient.findFirst({ where: (r, { eq }) => eq(r.id, id) })) ?? null) : null;
}

export async function lookupStop(token: string): Promise<StopState> {
  const row = await byStopToken(token);
  if (!row) return { status: "invalid" };
  return { status: row.unsubscribedAt || row.status !== "verified" ? "stopped" : "receiving", ...(await named(row)) };
}

/** The "Stop these reports" button. Recorded, never deleted, so the Reports screen shows who stopped. */
export async function stopExternalRecipient(token: string, visitor: Visitor): Promise<StopState> {
  const row = await byStopToken(token);
  if (!row) return { status: "invalid" };
  if (!row.unsubscribedAt) {
    const seen = truncateVisitor(visitor.ip, visitor.userAgent);
    await db.update(externalRecipient).set({ unsubscribedAt: new Date() }).where(eq(externalRecipient.id, row.id));
    await audit({ action: "report.recipient_unsubscribed", organizationId: row.organizationId, workspaceId: row.workspaceId, targetType: "external_recipient", targetId: row.email, summary: { after: { from: seen.ip, userAgent: seen.userAgent } } });
  }
  return { status: "stopped", ...(await named(row)) };
}
