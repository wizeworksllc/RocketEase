/*
 * The arithmetic behind the console's cost screens — pure, so the groupings and
 * the "near the limit" rule are tested without a database.
 */
import type { JobKind } from "@rocketease/media";

export type SpendRow = { organizationId: string; name: string; adapter: string; jobs: number; costUsd: number };

/** A plain word for each kind of job; the console groups by what a person would call it. */
const KIND_GROUP: Record<JobKind, { kind: string; label: string }> = {
  product_still: { kind: "image", label: "Pictures" },
  scene_still: { kind: "image", label: "Pictures" },
  typographic_still: { kind: "image", label: "Pictures" },
  product_motion: { kind: "video", label: "Video" },
  hero_shot: { kind: "video", label: "Video" },
  sequence: { kind: "video", label: "Video" },
  broll: { kind: "video", label: "Video" },
  footage_edit: { kind: "video", label: "Video" },
  performance: { kind: "video", label: "Video" },
  voiceover: { kind: "voice", label: "Voice" },
  dub: { kind: "voice", label: "Voice" },
  voice_clone: { kind: "voice", label: "Voice" },
  music: { kind: "sound", label: "Sound" },
  sfx: { kind: "sound", label: "Sound" },
  transcribe: { kind: "transcript", label: "Transcripts" },
};

export const kindGroup = (jobKind: string) => KIND_GROUP[jobKind as JobKind] ?? { kind: "other", label: "Other" };

const VENDOR_LABEL: Record<string, string> = { fal: "fal", "azure-openai": "Azure OpenAI", "azure-sora": "Azure OpenAI", "azure-speech": "Azure OpenAI", openai: "OpenAI", mock: "Mock (no charge)" };

export const vendorOf = (adapter: string) => VENDOR_LABEL[adapter] ?? adapter;

/** "2026-12" → that UTC month; anything else → null. */
export function monthRange(month: string): { start: Date; end: Date } | null {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  return { start: new Date(Date.UTC(y, mo, 1)), end: new Date(Date.UTC(y, mo + 1, 1)) };
}

export const monthOf = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;

/** Whole percent of the ceiling; null when there is no ceiling to measure against. */
export const percentOf = (spent: number, ceiling: number | null) => (ceiling ? Math.round((spent / ceiling) * 100) : null);

export const NEAR_LIMIT_PERCENT = 80;

const round = (n: number) => Math.round(n * 1_000_000) / 1_000_000;

function sumBy<K>(rows: SpendRow[], key: (r: SpendRow) => K) {
  const out = new Map<K, { jobs: number; costUsd: number; first: SpendRow }>();
  for (const r of rows) {
    const cur = out.get(key(r)) ?? { jobs: 0, costUsd: 0, first: r };
    out.set(key(r), { jobs: cur.jobs + r.jobs, costUsd: cur.costUsd + r.costUsd, first: cur.first });
  }
  return [...out.entries()];
}

export function summarizeSpend(rows: SpendRow[], ceiling: number | null) {
  const byVendor = sumBy(rows, (r) => vendorOf(r.adapter))
    .map(([label, v]) => ({ vendor: label, label, jobs: v.jobs, vendorCostUsd: round(v.costUsd) }))
    .sort((a, b) => b.vendorCostUsd - a.vendorCostUsd);
  const byOrganization = sumBy(rows, (r) => r.organizationId)
    .map(([organizationId, v]) => ({ organizationId, name: v.first.name, jobs: v.jobs, vendorCostUsd: round(v.costUsd), percent: percentOf(v.costUsd, ceiling) }))
    .sort((a, b) => b.vendorCostUsd - a.vendorCostUsd);
  const top = byOrganization[0];
  return {
    vendorCostUsd: round(rows.reduce((s, r) => s + r.costUsd, 0)),
    jobs: rows.reduce((s, r) => s + r.jobs, 0),
    nearLimit: byOrganization.filter((o) => (o.percent ?? 0) >= NEAR_LIMIT_PERCENT).length,
    highest: top ? { organizationId: top.organizationId, name: top.name, percent: top.percent } : null,
    byVendor,
    byOrganization,
  };
}
