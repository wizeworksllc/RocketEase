"use client";

import Link from "next/link";
import { workspacePath } from "@/lib/nav";
import { METRICS, formatMetric } from "@/lib/analytics/metrics";
import { trackingUnavailable } from "@/lib/tracking/availability";
import type { AnalyticsData } from "@/lib/analytics/screen";
import { MissingValue } from "@/components/shared/hint";
import { Panel } from "./panels";
import { WhyLine } from "./why-line";

/** Attribution is deterministic (campaign tagging + provider-reported paid results); the model/window/freshness always show (analytics.md). */
export function AttributionPanel({ data }: { data: AnalyticsData }) {
  const a = data.paidAttribution;
  const c = data.conversionProvenance;
  return (
    <section className="rounded-box border border-base-300 p-4" aria-label="Attribution summary">
      <h2 className="text-sm font-semibold">Attribution summary</h2>
      {a && (
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-secondary">Model</dt><dd>Deterministic campaign tagging · {a.model}</dd>
          <dt className="text-secondary">Window</dt><dd>{a.window}</dd>
          <dt className="text-secondary">Source</dt><dd>{a.sources.join(", ")}</dd>
          <dt className="text-secondary">Currency</dt><dd>{a.currency} (no conversion applied)</dd>
          <dt className="text-secondary">Freshness</dt><dd>{a.freshLabel ?? "never synced"}</dd>
          <dt className="text-secondary">Paid conversions</dt><dd className="font-semibold">{formatMetric(METRICS.conversions, data.paid.conversions ?? 0)}</dd>
        </dl>
      )}
      {c && <SourceAttribution data={data} />}
      {!a && !c && (
        <div className="mt-3 flex flex-col gap-2 text-sm">
          <p className="text-secondary">Shows which campaigns earned conversions, once there is a source to count them.</p>
          <Link href={workspacePath(data.workspaceId, "settings/tracking")} className="py-1 font-medium hover:underline">Set up tracking →</Link>
          <Link href={workspacePath(data.workspaceId, "campaigns")} className="py-1 font-medium hover:underline">Connect an ad account in Campaigns →</Link>
        </div>
      )}
    </section>
  );
}

/** Site-reported half of attribution: what the tracking sources say and when they last said it. */
function SourceAttribution({ data }: { data: AnalyticsData }) {
  const c = data.conversionProvenance!;
  const revenue = data.paid.revenue ?? data.organic.revenue ?? null;
  return (
    <div className={data.paidAttribution ? "mt-4 border-t border-base-300 pt-3" : "mt-3"}>
      <h3 className="text-xs font-semibold uppercase tracking-wide text-secondary">Site-reported conversions</h3>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-secondary">Model</dt><dd>{c.model}</dd>
        <dt className="text-secondary">Window</dt><dd>{c.window}</dd>
        <dt className="text-secondary">Source</dt><dd>{c.sources.join(", ")}</dd>
        <dt className="text-secondary">Currency</dt><dd>{c.currency} (no conversion applied)</dd>
        <dt className="text-secondary">Freshness</dt><dd>{data.conversionsRefreshedLabel ?? "never synced"}</dd>
        <dt className="text-secondary">Revenue</dt><dd className="font-semibold">{revenue === null ? <span className="text-secondary">unavailable</span> : formatMetric(METRICS.revenue, revenue)}</dd>
      </dl>
      <p className="mt-2 text-xs text-secondary">Paid clicks are counted once by the ad platform and never again here, so the two halves can be added.</p>
    </div>
  );
}

export function FunnelPanel({ data }: { data: AnalyticsData }) {
  const why = (k: "sessions" | "conversions") => trackingUnavailable(k, data.conversions, data.paid);
  const steps: { k: keyof typeof METRICS; v: number | null; why?: string | null }[] = [
    { k: "reach", v: data.organic.reach ?? null },
    { k: "engagement", v: data.organic.engagement ?? null },
    { k: "link_clicks", v: data.organic.link_clicks ?? null },
    { k: "sessions", v: why("sessions") ? null : (data.organic.sessions ?? null), why: why("sessions") },
    { k: "conversions", v: why("conversions") ? null : (data.organic.conversions ?? null), why: why("conversions") },
  ];
  const top = steps[0].v ?? 0;
  return (
    <Panel title="Conversion funnel" info="ctr">
      <ol className="flex flex-col gap-3">
        {steps.map((s, i) => {
          const prev = i > 0 ? steps[i - 1].v : null;
          const rate = s.v !== null && prev ? `${((s.v / prev) * 100).toFixed(1)}% of ${METRICS[steps[i - 1].k].name.toLowerCase()}` : null;
          const width = s.v !== null && top ? Math.max(2, (s.v / top) * 100) : 0;
          return (
            <li key={s.k} className="text-sm">
              <div className="flex items-baseline gap-2">
                <span className="flex-1">{METRICS[s.k].name}</span>
                {rate && <span className="text-xs text-secondary">{rate}</span>}
                <span className="w-16 text-right font-semibold">{s.v === null ? <MissingValue reason={s.why ?? METRICS[s.k].unavailable} label={METRICS[s.k].name} /> : formatMetric(METRICS[s.k], s.v)}</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-base-200" aria-hidden="true"><div className="h-full rounded-full bg-base-content" style={{ width: `${width}%` }} /></div>
            </li>
          );
        })}
      </ol>
      <div className="mt-auto pt-3"><FunnelNote data={data} /></div>
    </Panel>
  );
}

/** Says which source the last two steps came from, or what is missing and where to fix it. */
function FunnelNote({ data }: { data: AnalyticsData }) {
  const why = trackingUnavailable("conversions", data.conversions, data.paid);
  if (why) return <WhyLine reason={why} workspaceId={data.workspaceId} title="Sessions and conversions" />;
  const names = data.conversions.sources.filter((s) => s.status === "healthy").map((s) => s.name).join(", ");
  return <p className="text-xs text-secondary">Sessions and conversions from {names || "your ad accounts"}{data.conversionsRefreshedLabel ? `, last synced ${data.conversionsRefreshedLabel}` : ""}. Reach through link clicks are organic figures from the networks.</p>;
}

