/*
 * Organizations as the operator console lists them: names, sizes, betas and
 * our cost. Never content, never members' details.
 */
import "server-only";
import { desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { member, organization } from "@/db/schema/auth";
import { workspace } from "@/db/schema/app";
import { featureGrant } from "@/db/schema/features";
import { describeGrants, type BetaFeature } from "@/lib/features";
import { BETA_LABELS } from "@/lib/features/labels";
import { perOrgMonthCeiling } from "@/lib/media/ceiling";
import { betasFor } from "./betas";
import { monthOf, monthRange } from "./spend-rules";
import { organizationSpend, spendByOrganization } from "./spend";

export type ListQuery = { q: string | null; beta: BetaFeature | null; limit: number; offset: number };

// Fully qualified: Drizzle prints a bare "id" here, which the subquery binds to its own table.
const outerId = sql.raw(`"organization"."id"`);
const workspaceCount = sql<number>`(select count(*)::int from ${workspace} w where w.organization_id = ${outerId})`;
const memberCount = sql<number>`(select count(*)::int from ${member} m where m.organization_id = ${outerId})`;

/** Escape LIKE wildcards so a search for "50%" means that text. */
const likeTerm = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

async function matchingIds(q: ListQuery["q"]) {
  const where = q ? or(ilike(organization.name, likeTerm(q)), ilike(organization.slug, likeTerm(q))) : undefined;
  return db.select({ id: organization.id }).from(organization).where(where).orderBy(desc(organization.createdAt));
}

async function grantsByOrg(ids: string[]) {
  if (ids.length === 0) return new Map<string, (typeof featureGrant.$inferSelect)[]>();
  const rows = await db.select().from(featureGrant).where(inArray(featureGrant.organizationId, ids));
  const out = new Map<string, (typeof featureGrant.$inferSelect)[]>();
  for (const r of rows) out.set(r.organizationId, [...(out.get(r.organizationId) ?? []), r]);
  return out;
}

export async function listOrganizations(query: ListQuery, now = new Date()) {
  const ids = (await matchingIds(query.q)).map((r) => r.id);
  const grants = await grantsByOrg(ids);
  const decided = ids.map((id) => ({ id, betas: describeGrants(id, grants.get(id) ?? [], now) }));
  const kept = query.beta ? decided.filter((d) => d.betas.some((b) => b.feature === query.beta && b.allowed)) : decided;
  const page = kept.slice(query.offset, query.offset + query.limit);
  const pageIds = page.map((p) => p.id);
  const month = monthOf(now);
  const [details, spend] = await Promise.all([
    pageIds.length ? db.select({ id: organization.id, name: organization.name, slug: organization.slug, createdAt: organization.createdAt, workspaces: workspaceCount, members: memberCount }).from(organization).where(inArray(organization.id, pageIds)) : [],
    spendByOrganization(pageIds, monthRange(month)!),
  ]);
  const byId = new Map(details.map((d) => [d.id, d]));
  const items = page.map((p) => {
    const d = byId.get(p.id)!;
    return {
      ...d,
      createdAt: d.createdAt.toISOString(),
      betas: p.betas.map((b) => ({ feature: b.feature, label: BETA_LABELS[b.feature].label, on: b.allowed })),
      spendUsd: spend.get(p.id) ?? 0,
    };
  });
  return { items, total: kept.length, ceilingUsd: perOrgMonthCeiling(), month };
}

export async function organizationDetail(id: string, now = new Date()) {
  const [org] = await db
    .select({ id: organization.id, name: organization.name, slug: organization.slug, createdAt: organization.createdAt, workspaces: workspaceCount, members: memberCount })
    .from(organization)
    .where(eq(organization.id, id));
  if (!org) return null;
  const month = monthOf(now);
  const [betas, spend] = await Promise.all([betasFor(id, now), organizationSpend(id, month, monthRange(month)!)]);
  return { ...org, createdAt: org.createdAt.toISOString(), betas, spend };
}
