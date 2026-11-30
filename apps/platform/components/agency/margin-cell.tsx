"use client";

import { MissingValue } from "@/components/shared/hint";
import { formatMoney, formatPct, type Money } from "@/lib/agency/margin";

export function MoneyCell({ value, currency, label, strong }: { value: Money; currency: string; label: string; strong?: boolean }) {
  if (value.cents === null) return <MissingValue reason={value.reason} label={label} />;
  return <span className={strong ? "font-semibold tabular-nums" : "tabular-nums"}>{formatMoney(value.cents, currency)}</span>;
}

export function PctCell({ value, reason }: { value: number | null; reason: string | null }) {
  if (value === null) return <MissingValue reason={reason} label="Margin %" />;
  return <span className={`tabular-nums ${value < 0 ? "text-error" : ""}`}>{formatPct(value)}</span>;
}

export function CountCell({ value, reason, label }: { value: number | null; reason: string | null; label: string }) {
  if (value === null) return <MissingValue reason={reason} label={label} />;
  return <span className="tabular-nums">{value}</span>;
}
