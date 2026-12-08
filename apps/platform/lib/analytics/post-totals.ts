import { sql, type SQL } from "drizzle-orm";
import { DAILY_POST_FACT_NETWORKS } from "@rocketease/providers";

type Range = { from: string; to: string };

const ref = (alias: string) => {
  if (!/^[a-z_]+$/.test(alias)) throw new Error(`post-totals: bad alias ${alias}`);
  return sql.raw(`"${alias}"`);
};

// A running-total row: an organic post fact on a snapshot network. Channel facts, paid facts (the ads API
// reports one value per day) and daily networks' post facts are each that day's own value.
function isSnapshot(t: SQL): SQL {
  const daily = DAILY_POST_FACT_NETWORKS.length ? sql.join(DAILY_POST_FACT_NETWORKS.map((n) => sql`${n}`), sql`, `) : sql`null`;
  return sql`(${t}.entity = 'post' and ${t}.scope = 'organic' and (select cs.network from channel cs where cs.id = ${t}.channel_id) not in (${daily}))`;
}

/** The other rows of the same post, metric and scope; `other` is a fixed alias in this file. */
function sameSeries(t: SQL, other: "newest" | "prev"): SQL {
  const o = sql.raw(other);
  return sql`${o}.entity = 'post' and ${o}.channel_id = ${t}.channel_id and ${o}.remote_id = ${t}.remote_id and ${o}.metric = ${t}.metric and ${o}.scope = ${t}.scope`;
}

/** True for a running-total row; `alias` names the metric_fact table in the caller's query. */
export const isRunningTotal = (alias: string) => isSnapshot(ref(alias));

// Should a total count this metric_fact row? A running-total row only when it is that post's newest for the
// metric (inside `range`, if given); every other row always.
export function countedFact(alias: string, range?: Range): SQL {
  const t = ref(alias);
  const inRange = range ? sql` and newest.day >= ${range.from} and newest.day <= ${range.to}` : sql``;
  return sql`(not ${isSnapshot(t)} or ${t}.day = (select max(newest.day) from metric_fact newest where ${sameSeries(t, "newest")}${inRange}))`;
}

// This row's value as ONE day's amount, for day-by-day charts: a running total minus the post's previous one.
export function dailyValue(alias: string): SQL {
  const t = ref(alias);
  const previous = sql`(select prev.value from metric_fact prev where ${sameSeries(t, "prev")} and prev.day < ${t}.day order by prev.day desc limit 1)`;
  return sql`(case when ${isSnapshot(t)} then ${t}.value - coalesce(${previous}, 0) else ${t}.value end)`;
}
