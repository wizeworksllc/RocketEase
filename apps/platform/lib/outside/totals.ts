import "server-only";
/*
 * A found post's totals as the network last reported them, per metric. Built on
 * countedFact, so a running total counts once and a daily network's days add up.
 */
import { sql } from "drizzle-orm";
import type { CanonicalMetric } from "@rocketease/providers";
import { db } from "@/db";
import { countedFact } from "@/lib/analytics/post-totals";

export type FoundTotals = { values: Partial<Record<CanonicalMetric, number>>; freshAt: Date | null };

export async function foundTotals(channelId: string, remoteId: string): Promise<FoundTotals> {
  const rows = (await db.execute(sql`
    select mf.metric, sum(mf.value)::float as value, max(mf.fresh_at) as fresh_at
    from metric_fact mf
    where mf.channel_id = ${channelId} and mf.remote_id = ${remoteId} and mf.entity = 'post' and mf.scope = 'organic' and ${countedFact("mf")}
    group by mf.metric`)) as unknown as { metric: CanonicalMetric; value: number; fresh_at: string | null }[];
  const values: FoundTotals["values"] = {};
  let freshAt: Date | null = null;
  for (const r of rows) {
    values[r.metric] = Number(r.value);
    const at = r.fresh_at ? new Date(r.fresh_at) : null;
    if (at && (!freshAt || at > freshAt)) freshAt = at;
  }
  return { values, freshAt };
}
