import type { InboxStats } from "@/lib/engagement/queries";
import { minutesLabel } from "@/lib/engagement/format";
import { Hint, MissingValue } from "@/components/shared/hint";

function Sparkline({ points }: { points: number[] }) {
  const w = 96;
  const h = 32;
  const max = Math.max(1, ...points);
  const d = points.map((v, i) => `${i === 0 ? "M" : "L"}${((i / (points.length - 1)) * w).toFixed(1)},${(h - (v / max) * (h - 4) - 2).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-8 w-24 shrink-0" aria-hidden="true">
      <path d={d} fill="none" className="stroke-base-content" strokeWidth="1.5" strokeLinejoin="round" />
      {points.map((v, i) => (<circle key={i} cx={(i / (points.length - 1)) * w} cy={h - (v / max) * (h - 4) - 2} r="1.5" className="fill-base-content" />))}
    </svg>
  );
}

type Card = { label: string; value: React.ReactNode; note: string; warn?: boolean; spark?: boolean };

/** Stat row from the mockup: only numbers we actually measure (no satisfaction/conversions yet). */
export function InboxStatsRow({ stats }: { stats: InboxStats }) {
  const response = stats.avgFirstResponseMinutes === null
    ? <MissingValue label="Average first response" reason="No conversation got a first reply in the last 7 days, so there is nothing to average." />
    : minutesLabel(stats.avgFirstResponseMinutes);
  const cards: Card[] = [
    { label: "Average first response", value: response, note: "Last 7 days" },
    { label: "Unresolved conversations", value: String(stats.unresolved), note: stats.overdue ? `${stats.overdue} past response target` : "None past response target", warn: stats.overdue > 0, spark: true },
    { label: "Assigned to you", value: String(stats.assignedToMe), note: "Open or snoozed" },
    { label: "Resolved this week", value: String(stats.resolvedThisWeek), note: "Last 7 days" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="min-w-0 rounded-box border border-base-300 p-3 sm:p-4">
          <div className="text-sm text-secondary">{c.label}</div>
          <div className="mt-1 flex items-end justify-between gap-3">
            <div className="text-2xl font-bold tracking-tight">{c.value}</div>
            {c.spark && <Hint text="New messages, last 7 days"><span className="hidden sm:block"><Sparkline points={stats.inboundByDay} /></span></Hint>}
          </div>
          <div className={`mt-1 text-xs ${c.warn ? "font-medium text-error" : "text-secondary"}`}>{c.warn && <span aria-hidden="true">! </span>}{c.note}</div>
        </div>
      ))}
    </div>
  );
}
