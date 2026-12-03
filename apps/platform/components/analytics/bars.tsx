"use client";

import type { SeriesPoint } from "@/lib/analytics/queries";
import { AXIS_FONT, color, dayLabel, groupByNetwork, labelStep, niceMax, short } from "./charts";
import { useSize } from "./use-size";

/** Stacked bars per day (followers by network), grown to the card's free height. */
export function StackedBars({ points }: { points: SeriesPoint[] }) {
  const [ref, size] = useSize<HTMLDivElement>();
  if (points.length === 0) return <p className="py-10 text-center text-sm text-secondary">No data in this period.</p>;
  return (
    <div ref={ref} className="relative min-h-40 w-full flex-1">
      {size.w > 0 && <BarsSvg points={points} W={size.w} H={Math.max(160, size.h)} />}
    </div>
  );
}

function BarsSvg({ points, W, H }: { points: SeriesPoint[]; W: number; H: number }) {
  const { days, networks, byNet } = groupByNetwork(points);
  const padL = 40;
  const padB = 22;
  const plot = H - padB - 8;
  const max = niceMax(Math.max(1, ...days.map((d) => networks.reduce((s, n) => s + (byNet.get(n)!.get(d) ?? 0), 0))));
  const slot = (W - padL - 4) / days.length;
  const bw = Math.max(3, slot * 0.6);
  const x = (i: number) => padL + (i + 0.5) * slot - bw / 2;
  const step = labelStep(days.length, W - padL);
  return (
    <svg width={W} height={H} className="absolute inset-0" role="img" aria-label="Followers by network per day">
      {[0, 0.5, 1].map((t) => (<g key={t}><line x1={padL} x2={W - 4} y1={8 + (1 - t) * plot} y2={8 + (1 - t) * plot} className="stroke-base-300" strokeWidth="1" /><text x={padL - 6} y={8 + (1 - t) * plot + 4} textAnchor="end" className="fill-secondary" fontSize={AXIS_FONT}>{short(max * t)}</text></g>))}
      {days.map((d, i) => {
        let acc = 0;
        return (
          <g key={d}>
            {networks.map((n) => {
              const v = byNet.get(n)!.get(d) ?? 0;
              const top = 8 + (1 - (acc + v) / max) * plot;
              acc += v;
              return <rect key={n} x={x(i)} y={top} width={bw} height={(v / max) * plot} fill={color(n)}><title>{`${dayLabel(d)}: ${v.toLocaleString()}`}</title></rect>;
            })}
            {i % step === 0 && <text x={x(i) + bw / 2} y={H - 6} textAnchor="middle" className="fill-secondary" fontSize={AXIS_FONT}>{dayLabel(d)}</text>}
          </g>
        );
      })}
    </svg>
  );
}

/** Donut with a total in the middle. `total: null` is unknown, never drawn as a zero. */
export function Donut({ slices, total }: { slices: { network: string; value: number }[]; total: number | null }) {
  const R = 44;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <svg viewBox="0 0 120 120" className="h-40 w-40 shrink-0" role="img" aria-label="Share by network">
      {slices.map((s, i) => {
        const frac = total ? s.value / total : 0;
        const el = <circle key={i} cx="60" cy="60" r={R} fill="none" stroke={color(s.network)} strokeWidth="18" strokeDasharray={`${(frac * C).toFixed(2)} ${(C - frac * C).toFixed(2)}`} strokeDashoffset={-offset * C} transform="rotate(-90 60 60)" />;
        offset += frac;
        return el;
      })}
      {!total && <circle cx="60" cy="60" r={R} fill="none" className="stroke-base-300" strokeWidth="18" />}
      <text x="60" y="58" textAnchor="middle" fontSize="15" fontWeight="700" className="fill-base-content">{total === null ? "—" : short(total)}</text>
      <text x="60" y="72" textAnchor="middle" fontSize="9" className="fill-secondary">{total === null ? "Unavailable" : "Total"}</text>
    </svg>
  );
}
