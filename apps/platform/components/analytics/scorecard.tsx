"use client";

import { HelpNote, HelpPanel, HelpRows } from "@/components/shared/hint";
import type { MetricContract } from "@/lib/analytics/metrics";
import { DEFINITIONS_VERSION, formatMetric } from "@/lib/analytics/metrics";
import type { ScoreCard } from "@/lib/analytics/screen";
import { breakLabel, PROVIDER_LABEL } from "@/lib/analytics/breaks";
import { WhyLine } from "./why-line";

/** Network names, not API names. The mock provider is a development tool, never a source a customer sees. */
function sourceNames(m: MetricContract): string {
  const names = Object.keys(m.providers).flatMap((k) => (k === "mock" ? [] : k === "meta" ? ["Facebook", "Instagram"] : [PROVIDER_LABEL[k as keyof typeof PROVIDER_LABEL]]));
  return names.join(", ") || "None connected";
}

/** Every metric carries its contract (ANA-002): definition, formula, freshness, caveats. */
export function MetricInfo({ m, freshness }: { m: MetricContract; freshness: string | null }) {
  return (
    <HelpPanel title={m.name}>
      <p className="mt-1 leading-relaxed">{m.definition}</p>
      <HelpRows rows={[["Formula", m.formula], ["Sources", sourceNames(m)], ["Freshness", `Within ${m.freshnessHours} h · last update ${freshness ?? "never"}`]]} />
      {m.caveat && <HelpNote>{m.caveat}</HelpNote>}
      {m.breaks?.map((b) => (<HelpNote key={b.effectiveFrom + b.provider}>{breakLabel(b)} on {b.effectiveFrom}: {b.previous.name} → {b.next.name}. Series are split here, never joined.</HelpNote>))}
      <p className="mt-3 text-xs text-secondary">Definitions v{DEFINITIONS_VERSION}</p>
    </HelpPanel>
  );
}

/** One row on wide screens with no empty columns, whatever the card count. */
const COLS: Record<number, string> = {
  1: "lg:grid-cols-1", 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4",
  5: "lg:grid-cols-3 xl:grid-cols-5", 6: "lg:grid-cols-3 xl:grid-cols-6", 7: "lg:grid-cols-4 xl:grid-cols-7", 8: "lg:grid-cols-4 xl:grid-cols-8",
};

export function Scorecards({ cards, compareLabel, freshness, workspaceId }: { cards: ScoreCard[]; compareLabel: string | null; freshness: string | null; workspaceId: string }) {
  return (
    <div className={`grid grid-cols-2 gap-3 ${COLS[Math.min(cards.length, 8)] ?? COLS[8]}`}>
      {cards.map((c) => (
        <div key={c.contract.key} className="rounded-box border border-base-300 p-4 max-lg:odd:last:col-span-2">
          <div className="flex items-center text-sm text-secondary">{c.contract.name}<MetricInfo m={c.contract} freshness={freshness} /></div>
          {c.unavailable ? (
            <>
              <div className="mt-1 text-2xl font-bold tracking-tight text-secondary">—</div>
              <div className="mt-1"><WhyLine reason={c.unavailable} workspaceId={workspaceId} title={c.contract.name} /></div>
            </>
          ) : (
            <>
              <div className="mt-1 text-2xl font-bold tracking-tight">{formatMetric(c.contract, c.value)}</div>
              {c.delta && compareLabel ? (
                <p className="mt-1 text-xs"><span className={c.delta.pct === null ? "text-secondary" : c.delta.abs >= 0 ? "text-success" : "text-error"}>{c.delta.label}</span><span className="text-secondary"> vs {compareLabel}</span></p>
              ) : (
                <p className="mt-1 text-xs text-secondary">{compareLabel ? <>No data for <span className="whitespace-nowrap">{compareLabel}</span></> : "No comparison"}</p>
              )}
            </>
          )}
        </div>
      ))}
    </div>
  );
}
