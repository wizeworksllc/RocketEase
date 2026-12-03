/*
 * Our cost of goods, read for the operator console. Months match the ceiling
 * (lib/media/ceiling.ts): a job counts in the UTC month it was created, and a
 * job counts once the vendor's cost is recorded on it.
 */
import "server-only";
import { and, count, eq, gte, inArray, isNotNull, lt, sum } from "drizzle-orm";
import { db } from "@/db";
import { aiUsage } from "@/db/schema/ai-usage";
import { organization } from "@/db/schema/auth";
import { mediaJob } from "@/db/schema/media";
import { musicMix, musicVendorCall } from "@/db/schema/music";
import { perJobCeiling, perOrgMonthCeiling } from "@/lib/media/ceiling";
import { musicCatalog } from "@/lib/music";
import { kindGroup, summarizeSpend, type SpendRow } from "./spend-rules";

const usd = (n: number) => Math.round(n * 1_000_000) / 1_000_000;

const inMonth = (r: { start: Date; end: Date }) => and(gte(mediaJob.createdAt, r.start), lt(mediaJob.createdAt, r.end), isNotNull(mediaJob.vendorCostUsd));

/** Cost per organization and adapter in one month. */
async function spendRows(range: { start: Date; end: Date }, organizationIds?: string[]): Promise<SpendRow[]> {
  const where = organizationIds ? and(inMonth(range), inArray(mediaJob.organizationId, organizationIds)) : inMonth(range);
  const rows = await db
    .select({ organizationId: mediaJob.organizationId, name: organization.name, adapter: mediaJob.adapter, jobs: count(), cost: sum(mediaJob.vendorCostUsd) })
    .from(mediaJob)
    .innerJoin(organization, eq(organization.id, mediaJob.organizationId))
    .where(where)
    .groupBy(mediaJob.organizationId, organization.name, mediaJob.adapter);
  return rows.map((r) => ({ organizationId: r.organizationId, name: r.name, adapter: r.adapter, jobs: r.jobs, costUsd: Number(r.cost ?? 0) }));
}

/** Each organization's cost this month, for the list. */
export async function spendByOrganization(organizationIds: string[], range: { start: Date; end: Date }): Promise<Map<string, number>> {
  if (organizationIds.length === 0) return new Map();
  const rows = await spendRows(range, organizationIds);
  const out = new Map<string, number>();
  for (const r of rows) out.set(r.organizationId, (out.get(r.organizationId) ?? 0) + r.costUsd);
  return out;
}

/** The free credits do not renew, so this counts every recorded call, not one month's. */
async function epidemicUsage() {
  const catalog = musicCatalog();
  if (catalog?.key !== "epidemic") return null;
  const rows = await db
    .select({ kind: musicVendorCall.kind, calls: count(), credits: sum(musicVendorCall.credits) })
    .from(musicVendorCall)
    .where(eq(musicVendorCall.catalog, "epidemic"))
    .groupBy(musicVendorCall.kind);
  const of = (k: string) => rows.find((r) => r.kind === k);
  return {
    creditsUsed: rows.reduce((s, r) => s + Number(r.credits ?? 0), 0),
    creditsTotal: Number(process.env.EPIDEMIC_FREE_CREDITS ?? 25_000),
    downloads: of("download")?.calls ?? 0,
    previews: of("preview")?.calls ?? 0,
  };
}

/**
 * Songs bought this month (each download is a song we pay for once and reuse,
 * lib/music/scope.ts) against the mixes made. Cost is null when a download has
 * no recorded price — unknown, never 0.
 */
async function songsUsage(range: { start: Date; end: Date }) {
  const [bought] = await db
    .select({ n: count(), priced: count(musicVendorCall.costUsd), cost: sum(musicVendorCall.costUsd) })
    .from(musicVendorCall)
    .where(and(eq(musicVendorCall.kind, "download"), gte(musicVendorCall.createdAt, range.start), lt(musicVendorCall.createdAt, range.end)));
  const [mixes] = await db
    .select({ n: count() })
    .from(musicMix)
    .where(and(eq(musicMix.state, "ready"), gte(musicMix.updatedAt, range.start), lt(musicMix.updatedAt, range.end)));
  const n = bought?.n ?? 0;
  return { bought: n, mixes: mixes?.n ?? 0, costUsd: n > (bought?.priced ?? 0) ? null : usd(Number(bought?.cost ?? 0)) };
}

export async function spendReport(month: string, range: { start: Date; end: Date }) {
  const ceiling = perOrgMonthCeiling();
  const summary = summarizeSpend(await spendRows(range), ceiling);
  return { month, ceilingUsd: ceiling, perJobCeilingUsd: perJobCeiling(), ...summary, epidemic: await epidemicUsage(), songs: await songsUsage(range) };
}

/** Mixes finished this month, and the credits charged for them; an unpriced mix writes no usage row. */
async function musicLine(organizationId: string, range: { start: Date; end: Date }) {
  const [mixes] = await db
    .select({ n: count() })
    .from(musicMix)
    .where(and(eq(musicMix.organizationId, organizationId), eq(musicMix.state, "ready"), gte(musicMix.updatedAt, range.start), lt(musicMix.updatedAt, range.end)));
  const [charged] = await db
    .select({ rows: count(), credits: sum(aiUsage.credits) })
    .from(aiUsage)
    .where(and(eq(aiUsage.organizationId, organizationId), eq(aiUsage.kind, "music"), gte(aiUsage.createdAt, range.start), lt(aiUsage.createdAt, range.end)));
  const n = mixes?.n ?? 0;
  return { mixes: n, credits: n > 0 && !charged?.rows ? null : Number(charged?.credits ?? 0) };
}

/** One organization's month by kind, plus the music mixes it was charged credits for. */
export async function organizationSpend(organizationId: string, month: string, range: { start: Date; end: Date }) {
  const rows = await db
    .select({ jobKind: mediaJob.jobKind, jobs: count(), cost: sum(mediaJob.vendorCostUsd), credits: sum(mediaJob.credits) })
    .from(mediaJob)
    .where(and(inMonth(range), eq(mediaJob.organizationId, organizationId)))
    .groupBy(mediaJob.jobKind);
  const byKind = new Map<string, { kind: string; label: string; jobs: number; vendorCostUsd: number; credits: number }>();
  for (const r of rows) {
    const g = kindGroup(r.jobKind);
    const cur = byKind.get(g.kind) ?? { ...g, jobs: 0, vendorCostUsd: 0, credits: 0 };
    byKind.set(g.kind, { ...cur, jobs: cur.jobs + r.jobs, vendorCostUsd: cur.vendorCostUsd + Number(r.cost ?? 0), credits: cur.credits + Number(r.credits ?? 0) });
  }
  const list = [...byKind.values()].map((k) => ({ ...k, vendorCostUsd: usd(k.vendorCostUsd) }));
  return {
    month,
    vendorCostUsd: usd(list.reduce((s, k) => s + k.vendorCostUsd, 0)),
    ceilingUsd: perOrgMonthCeiling(),
    byKind: list.sort((a, b) => b.vendorCostUsd - a.vendorCostUsd),
    music: await musicLine(organizationId, range),
  };
}
