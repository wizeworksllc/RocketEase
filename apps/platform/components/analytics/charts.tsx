"use client";

import type { SeriesPoint } from "@/lib/analytics/queries";
import { seriesBreakMarkers, splitAtBreaks, type BreakMarker } from "@/lib/analytics/breaks";
import type { DisplayMetric } from "@/lib/analytics/metrics";
import { networkLabel } from "@/lib/publishing/receipt-copy";
import { useSize } from "./use-size";

/** Brand colors are allowed only for network marks; charts use them to identify networks. */
export const NETWORK_COLOR: Record<string, string> = { instagram: "#e1306c", facebook: "#1877f2", linkedin: "#0a66c2", tiktok: "#111111", x: "#111111", youtube: "#ff0000", pinterest: "#bd081c", google_business: "#4285f4", threads: "#111111", bluesky: "#1185fe", mock: "#1d4ed8" };
export const color = (n: string) => NETWORK_COLOR[n] ?? "#525252";
export const short = (v: number) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(v >= 10_000 ? 0 : 1)}K` : String(Math.round(v)));
export const dayLabel = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function groupByNetwork(points: SeriesPoint[]) {
  const days = [...new Set(points.map((p) => p.day))].sort();
  const networks = [...new Set(points.map((p) => p.network))];
  const byNet = new Map(networks.map((n) => [n, new Map(points.filter((p) => p.network === n).map((p) => [p.day, p.value]))]));
  return { days, networks, byNet };
}

export function Legend({ networks, labels }: { networks: string[]; labels?: Record<string, string> }) {
  return (
    <ul className="flex flex-wrap items-center gap-3 text-xs text-secondary">
      {networks.map((n) => (<li key={n} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: color(n) }} />{labels?.[n] ?? networkLabel(n)}</li>))}
    </ul>
  );
}

/** Day runs that sit wholly on one side of every definition break, with their global offsets. */
function segmentsOf(days: string[], markers: BreakMarker[]) {
  let start = 0;
  return splitAtBreaks(days, markers).map((run) => { const s = start; start += run.length; return { start: s, run }; });
}

/**
 * Vertical rule where a provider changed what the metric counts. The series is
 * split either side of it — old and new definitions are never one line.
 */
function BreakMarkers({ markers, xOf, height }: { markers: BreakMarker[]; xOf: (i: number) => number; height: number }) {
  return (
    <>
      {markers.map((m) => {
        const x = (xOf(m.index - 1) + xOf(m.index)) / 2;
        return (
          <g key={`${m.metric}-${m.day}`}>
            <title>{m.tooltip}</title>
            <line x1={x} x2={x} y1={6} y2={height - 20} className="stroke-base-content/40" strokeWidth="1" strokeDasharray="3 3" />
            <text x={x + 3} y={14} className="fill-secondary" fontSize="11">{m.label}</text>
          </g>
        );
      })}
    </>
  );
}

/** Round an axis top up to 1, 2, 2.5 or 5 × 10ⁿ so the ticks read as plain numbers. */
export function niceMax(v: number) {
  const p = 10 ** Math.floor(Math.log10(Math.max(1, v)));
  return ([1, 2, 2.5, 5, 10].find((m) => m * p >= v) ?? 10) * p;
}

/** Tick values that never repeat a label: a small top steps in whole numbers (0, 1, 2), not 0.2s. */
export function axisTicks(max: number, steps = 5) {
  const step = max / steps;
  if (Number.isInteger(step)) return Array.from({ length: steps + 1 }, (_, i) => step * i);
  const whole = [1, 2, 5, 10].find((c) => Math.floor(max / c) <= steps) ?? Math.ceil(step);
  return Array.from({ length: Math.floor(max / whole) + 1 }, (_, i) => whole * i);
}

/** Axis text in real pixels, matching text-xs elsewhere. */
export const AXIS_FONT = 11;
/** How many x labels fit: one per ~72px. */
export const labelStep = (count: number, width: number) => Math.max(1, Math.ceil(count / Math.max(2, Math.floor(width / 72))));

/** Multi-line trend, one line per network. `fill` grows it to the card's free height. */
export function LineChart({ points, metric = "engagement", height = 200, fill }: { points: SeriesPoint[]; metric?: DisplayMetric; height?: number; fill?: boolean }) {
  const [ref, size] = useSize<HTMLDivElement>();
  if (points.length === 0) return <p className="py-10 text-center text-sm text-secondary">No data in this period.</p>;
  return (
    <div ref={ref} className={`relative w-full ${fill ? "min-h-48 flex-1" : ""}`} style={fill ? undefined : { height }}>
      {size.w > 0 && <LineSvg points={points} metric={metric} W={size.w} H={Math.max(fill ? 192 : height, size.h)} />}
    </div>
  );
}

function LineSvg({ points, metric, W, H }: { points: SeriesPoint[]; metric: DisplayMetric; W: number; H: number }) {
  const { days, networks, byNet } = groupByNetwork(points);
  const padL = 40;
  const padB = 22;
  const max = niceMax(Math.max(1, ...points.map((p) => p.value)));
  const x = (i: number) => padL + (days.length > 1 ? (i / (days.length - 1)) * (W - padL - 10) : (W - padL) / 2);
  const y = (v: number) => 8 + (1 - v / max) * (H - padB - 8);
  const step = labelStep(days.length, W - padL);
  const markers = seriesBreakMarkers(metric, days);
  const segments = segmentsOf(days, markers);
  return (
    <svg width={W} height={H} className="absolute inset-0" role="img" aria-label={markers.length ? "Trend by network, split at a metric definition change" : "Trend by network"}>
      {axisTicks(max).map((v) => (<g key={v}><line x1={padL} x2={W - 4} y1={y(v)} y2={y(v)} className="stroke-base-300" strokeWidth="1" /><text x={padL - 6} y={y(v) + 4} textAnchor="end" className="fill-secondary" fontSize={AXIS_FONT}>{short(v)}</text></g>))}
      {days.map((d, i) => (i % step === 0 ? <text key={d} x={x(i)} y={H - 6} textAnchor="middle" className="fill-secondary" fontSize={AXIS_FONT}>{dayLabel(d)}</text> : null))}
      <BreakMarkers markers={markers} xOf={x} height={H} />
      {networks.map((n) => {
        const m = byNet.get(n)!;
        return (
          <g key={n}>
            {segments.map((seg) => (
              <path key={seg.start} d={seg.run.map((day, j) => `${j === 0 ? "M" : "L"}${x(seg.start + j).toFixed(1)},${y(m.get(day) ?? 0).toFixed(1)}`).join(" ")} fill="none" stroke={color(n)} strokeWidth="2" strokeLinejoin="round" />
            ))}
            {days.map((day, i) => (<circle key={day} cx={x(i)} cy={y(m.get(day) ?? 0)} r="2.5" fill={color(n)}><title>{`${networkLabel(n)} · ${dayLabel(day)}: ${(m.get(day) ?? 0).toLocaleString()}`}</title></circle>))}
          </g>
        );
      })}
    </svg>
  );
}
