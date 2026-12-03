"use client";

/* The middle of the raise window: the bar, the two choices, and what it can cost. */
import { Checkbox } from "@wizeworks/silicaui-react";
import type { CreditInfo } from "@/lib/actions/credit-limit";
import { maxOverCost, money } from "@/lib/billing/credit-offer-view";
import type { RaiseChoice } from "./raise-numbers";

const n = (v: number) => Math.round(v).toLocaleString("en-US");
const pct = (v: number, of: number) => `${Math.max(0, Math.min(100, (v / of) * 100)).toFixed(1)}%`;

function Bar({ info, needed, cap }: { info: CreditInfo; needed: number; cap: number }) {
  const label = info.canRaise ? "New limit" : "Limit";
  const max = Math.max(cap, info.used + needed);
  return (
    <div className="flex flex-col gap-1.5">
      <div role="img" aria-label={`${n(info.used)} used, this one needs ${n(needed)}, ${label.toLowerCase()} ${n(cap)}`} className="flex h-2 overflow-hidden rounded-full bg-base-200">
        <span className="bg-base-content" style={{ width: pct(info.used, max) }} />
        <span className="bg-warning" style={{ width: pct(needed, max) }} />
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-xs text-secondary">
        <span>Used {n(info.used)}</span>
        {needed > 0 && <span>+ this one {n(needed)}</span>}
        <span className="font-semibold text-base-content">{label} {n(cap)}</span>
      </div>
    </div>
  );
}

function Option({ c, on, pick }: { c: RaiseChoice; on: boolean; pick: () => void }) {
  return (
    <label className={`flex cursor-pointer items-center gap-3 rounded-box border p-3 ${on ? "border-base-content ring-1 ring-base-content" : "border-base-300 hover:border-base-content/40"}`}>
      <input type="radio" name="raise" className="radio radio-sm" checked={on} onChange={pick} />
      <span className="flex flex-col"><span className="font-semibold">{c.title}</span><span className="text-sm text-secondary">{c.note}</span></span>
    </label>
  );
}

function CostLine({ info, cap }: { info: CreditInfo; cap: number }) {
  if (info.mode === "free") return <p className="text-sm">Billing is not on yet, so nothing is charged.</p>;
  if (info.mode === "needs_plan") return <p className="text-sm">A higher limit needs a plan. Stripe&apos;s payment page opens next, then you come back here.</p>;
  const most = maxOverCost(cap, info.included, info.price);
  if (most === null || !info.price) return <p className="text-sm">Credits above the {n(info.included)} included are billed at your plan&apos;s price per credit. You pay only for what you use.</p>;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between gap-3 text-sm"><span>Most this month can cost over your plan</span><span className="font-semibold tabular-nums">{money(most, info.price.currency)}</span></div>
      <p className="text-xs text-secondary">You pay only for credits you use, at {money(info.price.perCredit, info.price.currency)} a credit above the {n(info.included)} included.</p>
    </div>
  );
}

type Props = { info: CreditInfo; needed: number; choices: RaiseChoice[]; add: number; setAdd: (n: number) => void; keep: boolean; setKeep: (k: boolean) => void };

export function RaiseBody({ info, needed, choices, add, setAdd, keep, setKeep }: Props) {
  const cap = info.cap + add;
  return (
    <div className="mt-4 flex flex-col gap-4">
      <Bar info={info} needed={needed} cap={info.canRaise ? cap : info.cap} />
      {info.canRaise && (
        <>
          <div role="radiogroup" aria-label="How many credits to add" className="flex flex-col gap-2">
            {choices.map((c) => <Option key={c.add} c={c} on={c.add === add} pick={() => setAdd(c.add)} />)}
          </div>
          <label className="flex items-center gap-2 text-sm"><Checkbox checked={keep} onChange={(e) => setKeep(e.target.checked)} />Keep this limit every month</label>
          <div className="flex flex-col gap-2 border-t border-base-300 pt-3">
            {/* Only billing makes "included" matter; with billing off it reads as a second, smaller limit. */}
            {info.mode === "billed" && <div className="flex justify-between gap-3 text-sm"><span>Included in your plan</span><span className="font-semibold tabular-nums">{n(info.included)}</span></div>}
            <div className="flex justify-between gap-3 text-sm"><span>{keep ? "New limit every month" : "New limit this month"}</span><span className="font-semibold tabular-nums">{n(cap)}</span></div>
            <CostLine info={info} cap={cap} />
          </div>
        </>
      )}
    </div>
  );
}
