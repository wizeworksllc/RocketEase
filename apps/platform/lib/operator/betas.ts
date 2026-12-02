/*
 * Betas as the operator console sees and changes them. A change is audited
 * against the TARGET organization, so the customer's own audit log shows that
 * WizeWorks acted on their account, and by whom.
 */
import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema/auth";
import { featureGrant } from "@/db/schema/features";
import { audit } from "@/lib/audit";
import { BETA_FEATURES, describeGrants, type BetaFeature } from "@/lib/features";
import { BETA_LABELS } from "@/lib/features/labels";
import type { Operator } from "./access";

export type OperatorBeta = {
  feature: BetaFeature;
  label: string;
  description: string;
  on: boolean;
  state: "enabled" | "disabled" | null;
  grantedBy: string | null;
  updatedAt: string | null;
  note: string | null;
  expiresAt: string | null;
};

type GrantRow = typeof featureGrant.$inferSelect & { userEmail: string | null };

async function grantRows(organizationId: string): Promise<GrantRow[]> {
  const rows = await db
    .select({ g: featureGrant, userEmail: user.email })
    .from(featureGrant)
    .leftJoin(user, eq(user.id, featureGrant.grantedByUserId))
    .where(eq(featureGrant.organizationId, organizationId));
  return rows.map((r) => ({ ...r.g, userEmail: r.userEmail }));
}

export async function betasFor(organizationId: string, now = new Date()): Promise<OperatorBeta[]> {
  const rows = await grantRows(organizationId);
  const byFeature = new Map(rows.map((r) => [r.feature, r]));
  return describeGrants(organizationId, rows, now).map((d) => {
    const feature = d.feature as BetaFeature;
    const row = byFeature.get(feature);
    return {
      feature,
      ...BETA_LABELS[feature],
      on: d.allowed,
      state: d.state,
      grantedBy: row?.grantedByOperator ?? row?.userEmail ?? null,
      updatedAt: row?.updatedAt.toISOString() ?? null,
      note: row?.note ?? null,
      expiresAt: d.expiresAt?.toISOString() ?? null,
    };
  });
}

export type BetaChange = { organizationId: string; feature: BetaFeature; enabled: boolean; note: string | null; expiresAt: Date | null };

/** Turn one beta on or off. Off keeps the row as `disabled`, so the history survives. */
export async function setBeta(c: BetaChange, op: Operator): Promise<OperatorBeta> {
  const state = c.enabled ? "enabled" : "disabled";
  const values = c.enabled ? { note: c.note, expiresAt: c.expiresAt } : {};
  await db
    .insert(featureGrant)
    .values({ organizationId: c.organizationId, feature: c.feature, state, grantedByOperator: op.email, grantedByUserId: null, ...values })
    .onConflictDoUpdate({
      target: [featureGrant.organizationId, featureGrant.feature],
      set: { state, grantedByOperator: op.email, grantedByUserId: null, updatedAt: new Date(), ...values },
    });
  await audit({
    action: c.enabled ? "operator.feature_grant" : "operator.feature_revoke",
    actorUserId: null,
    organizationId: c.organizationId,
    targetType: "feature_grant",
    targetId: c.feature,
    summary: { after: { feature: c.feature, state, expiresAt: c.expiresAt?.toISOString() ?? null, by: "wizeworks", operator: op.email, operatorId: op.id } },
  });
  const betas = await betasFor(c.organizationId);
  return betas.find((b) => b.feature === c.feature)!;
}

export const isKnownBeta = (f: string): f is BetaFeature => (BETA_FEATURES as readonly string[]).includes(f);
