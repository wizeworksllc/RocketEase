import { sql, type SQL } from "drizzle-orm";
import { DAILY_POST_FACT_NETWORKS } from "@rocketease/providers";

type Range = { from: string; to: string };

// Should a total count this metric_fact row? Channel facts and daily post facts: always. A snapshot post fact
// (a running total, stored once per pull) only when it is that post's newest for the metric, inside `range`.
export function countedFact(alias: string, range?: Range): SQL {
  if (!/^[a-z_]+$/.test(alias)) throw new Error(`countedFact: bad alias ${alias}`);
  const t = sql.raw(`"${alias}"`);
  const daily = DAILY_POST_FACT_NETWORKS.length ? sql.join(DAILY_POST_FACT_NETWORKS.map((n) => sql`${n}`), sql`, `) : sql`null`;
  const inRange = range ? sql` and newest.day >= ${range.from} and newest.day <= ${range.to}` : sql``;
  return sql`(${t}.entity <> 'post'
    or (select cs.network from channel cs where cs.id = ${t}.channel_id) in (${daily})
    or ${t}.day = (select max(newest.day) from metric_fact newest where newest.channel_id = ${t}.channel_id and newest.entity = 'post'
      and newest.remote_id = ${t}.remote_id and newest.metric = ${t}.metric and newest.scope = ${t}.scope${inRange}))`;
}
