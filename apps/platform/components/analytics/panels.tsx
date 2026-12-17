"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { METRICS, formatMetric } from "@/lib/analytics/metrics";
import { engagementOf } from "@/lib/analytics/derive";
import { trackingUnavailable } from "@/lib/tracking/availability";
import { filtersToQuery } from "@/lib/analytics/periods";
import type { AnalyticsData } from "@/lib/analytics/screen";
import { workspacePath } from "@/lib/nav";
import { formatInZone } from "@/lib/time";
import { NetMark } from "../net-mark";
import { NETWORK_LABEL } from "@/components/composer/types";
import { Donut, StackedBars } from "./bars";
import { Legend, LineChart } from "./charts";
import { MetricInfo } from "./scorecard";
import { MissingValue } from "@/components/shared/hint";

export function Panel({ title, info, action, children }: { title: string; info?: keyof typeof METRICS; action?: { label: string; href: string }; children: React.ReactNode }) {
  return (
    <section className="flex flex-col rounded-box border border-base-300 p-4" aria-label={title}>
      <div className="flex items-center justify-between gap-2"><h2 className="flex items-center text-sm font-semibold">{title}{info && <MetricInfo m={METRICS[info]} freshness={null} />}</h2></div>
      <div className="mt-3 flex flex-1 flex-col">{children}</div>
      {action && <Link href={action.href} className="mt-3 text-xs font-medium hover:underline">{action.label} →</Link>}
    </section>
  );
}

const ROWS = ["reach", "impressions", "engagement", "link_clicks"] as const;

export function OrganicVsPaid({ data }: { data: AnalyticsData }) {
  const hasPaid = data.paid.spend != null;
  const noSource = trackingUnavailable("conversions", data.conversions, {});
  const paidNote = hasPaid ? undefined : "No paid facts in this period. Connect an ad account from a campaign's Ads tab.";
  const value = (k: (typeof ROWS)[number], t: AnalyticsData["organic"], has: boolean) => (k === "engagement" ? engagementOf(t) : t[k]) ?? (has ? 0 : null);
  const organicNote = "No organic insights in this period. They arrive with the first sync of a connected channel.";
  const cell = (v: number | null, m: keyof typeof METRICS, why = paidNote) => (v === null ? <MissingValue reason={why} label={METRICS[m].name} /> : formatMetric(METRICS[m], v));
  return (
    <Panel title="Organic vs Paid performance" info="engagement">
      <table className="w-full text-sm">
        <thead className="text-xs text-secondary"><tr><th className="pb-2 text-left font-medium">Metric</th><th className="pb-2 text-right font-medium">Organic</th><th className="pb-2 text-right font-medium">Paid</th></tr></thead>
        <tbody className="divide-y divide-base-300">
          {ROWS.map((k) => (<tr key={k}><td className="py-2">{METRICS[k].name}</td><td className="py-2 text-right font-semibold">{cell(value(k, data.organic, data.hasData), k, organicNote)}</td><td className="py-2 text-right font-semibold">{cell(value(k, data.paid, hasPaid), k)}</td></tr>))}
          <tr><td className="py-2">Conversions</td><td className="py-2 text-right font-semibold">{noSource ? <MissingValue reason={noSource} label="Conversions" /> : cell(data.organic.conversions ?? 0, "conversions")}</td><td className="py-2 text-right font-semibold">{cell(data.paid.conversions ?? (hasPaid ? 0 : null), "conversions")}</td></tr>
          <tr><td className="py-2">Spend</td><td className="py-2 text-right text-secondary">n/a</td><td className="py-2 text-right font-semibold">{cell(data.paid.spend ?? null, "spend")}</td></tr>
        </tbody>
      </table>
      <p className="mt-2 text-xs text-secondary">{hasPaid ? `Paid figures are in ${data.paidAttribution?.currency ?? "the ad account currency"}; no currency conversion is applied.` : "Paid columns fill in once an ad account is connected and imported."}</p>
    </Panel>
  );
}

export function TrendPanel({ data }: { data: AnalyticsData }) {
  const router = useRouter();
  const networks = [...new Set(data.trend.map((p) => p.network))];
  const base = `${workspacePath(data.workspaceId, "analytics")}?${filtersToQuery(data.filters)}`;
  return (
    <section className="flex flex-col rounded-box border border-base-300 p-4" aria-label="Cross-channel trend">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center text-sm font-semibold">Cross-channel trend<MetricInfo m={METRICS[data.trendMetric]} freshness={null} /></h2>
        <select className="select select-sm w-auto" value={data.trendMetric} onChange={(e) => router.push(`${base}&trend=${e.target.value}`)} aria-label="Trend metric">
          {data.trendOptions.map((k) => (<option key={k} value={k}>{METRICS[k].name}</option>))}
        </select>
      </div>
      <div className="mt-3"><Legend networks={networks} /></div>
      <div className="mt-2 flex flex-1 flex-col"><LineChart points={data.trend} metric={data.trendMetric} fill /></div>
      {data.definitionChanges.length > 0 && (
        <div className="mt-2 rounded-field border border-base-300 p-2">
          <p className="text-xs font-medium">Definition changes in this range</p>
          <ul className="mt-1 flex flex-col gap-1 text-xs text-secondary">
            {data.definitionChanges.map((c, i) => (<li key={i}>{c}</li>))}
          </ul>
          <p className="mt-1 text-xs text-secondary">The line is cut at the change: values either side are different measurements and are never joined.</p>
        </div>
      )}
    </section>
  );
}

export function AudiencePanel({ data }: { data: AnalyticsData }) {
  const networks = [...new Set(data.followers.map((p) => p.network))];
  const total = data.followersTotal;
  const prev = data.followersPrev;
  const pct = total !== null && prev ? ((total - prev) / prev) * 100 : null;
  return (
    <Panel title="Audience growth" info="followers">
      <div className="text-xs text-secondary">Total followers</div>
      <div className="flex items-baseline gap-2"><span className="text-2xl font-bold tracking-tight">{total === null ? "—" : total.toLocaleString()}</span>{pct !== null && <span className={`text-xs ${pct >= 0 ? "text-success" : "text-error"}`}>{pct >= 0 ? "↑" : "↓"} {Math.abs(pct).toFixed(1)}%{data.compareLabel ? ` vs ${data.compareLabel}` : ""}</span>}</div>
      <div className="mt-2"><Legend networks={networks} /></div>
      <div className="mt-2 flex flex-1 flex-col"><StackedBars points={data.followers} /></div>
    </Panel>
  );
}

export function ChannelMixPanel({ data }: { data: AnalyticsData }) {
  // Engagement unknown must not render as 0 here while the scorecard above calls
  // it Unavailable — same metric, same period, so it gets the same answer.
  const unavailable = data.scorecard.find((s) => s.contract.key === "engagement")?.unavailable ?? null;
  const known = !unavailable && data.mix.length > 0;
  const total = known ? data.mix.reduce((s, m) => s + m.value, 0) : null;
  return (
    <Panel title="Channel mix (by engagement)" info="engagement">
      <div className="flex flex-1 flex-wrap items-center justify-center gap-6">
        <Donut slices={known ? data.mix : []} total={total} />
        <ul className="flex min-w-40 flex-1 flex-col gap-2 text-sm">
          {known &&
            data.mix.map((m) => (<li key={m.channelId} className="flex items-center gap-2"><NetMark network={m.network} size={14} /><span className="min-w-0 flex-1 truncate">{m.name}</span><span className="font-semibold">{formatMetric(METRICS.engagement, m.value)}</span><span className="text-xs text-secondary">({total ? ((m.value / total) * 100).toFixed(1) : "0.0"}%)</span></li>))}
          {!known && <li className="max-w-60 text-xs text-secondary">{unavailable ?? "No engagement recorded on any channel in this period."}</li>}
        </ul>
      </div>
    </Panel>
  );
}

export function TopPostsPanel({ data }: { data: AnalyticsData }) {
  const router = useRouter();
  const base = `${workspacePath(data.workspaceId, "analytics")}?${filtersToQuery(data.filters)}`;
  return (
    <section className="flex flex-col rounded-box border border-base-300 p-4" aria-label="Top posts">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Top posts</h2>
        <select className="select select-sm w-auto" value={data.topBy} onChange={(e) => router.push(`${base}&top=${e.target.value}`)} aria-label="Rank top posts by"><option value="engagement">By engagement</option><option value="reach">By reach</option><option value="link_clicks">By link clicks</option></select>
      </div>
      {data.top.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-6 text-center"><p className="text-sm font-semibold">No post numbers yet</p><p className="mt-1 max-w-65 text-sm text-secondary">Posts show here once they are live in this period and their numbers arrive.</p></div>
      ) : (
      <table className="mt-3 w-full table-fixed text-sm">
        <thead className="text-xs text-secondary"><tr><th className="pb-1 text-left font-medium">Post</th><th className="w-16 pb-1 text-right font-medium">Reach</th><th className="w-24 pb-1 text-right font-medium">Engagement</th></tr></thead>
        <tbody className="divide-y divide-base-300">
          {data.top.map((p, i) => (<tr key={i}><td className="py-2"><Link href={workspacePath(data.workspaceId, `posts/${p.itemId}`)} className="flex min-w-0 items-center gap-2 hover:underline"><NetMark network={p.network} size={14} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{p.title}</span><span className="block truncate text-xs text-secondary">{formatInZone(p.publishedAt, data.timezone, { month: "short", day: "numeric", year: "numeric" })} · {p.channelName}{p.madeOutside ? ` · Made in the ${NETWORK_LABEL[p.network] ?? p.network} app` : ""}</span></span></Link></td><td className="py-2 text-right">{formatMetric(METRICS.reach, p.reach)}</td><td className="py-2 text-right font-semibold">{formatMetric(METRICS.engagement, p.engagement)}</td></tr>))}
        </tbody>
      </table>
      )}
      <Link href={workspacePath(data.workspaceId, "posts")} className="mt-auto block pt-3 text-xs font-medium hover:underline">View all posts →</Link>
    </section>
  );
}
