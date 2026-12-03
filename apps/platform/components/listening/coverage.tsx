import type { Coverage } from "@/lib/listening/coverage";

type Row = Coverage & { key: string; state: string | null };

/** Status is a glyph and a label, never colour alone; the words are the network's own (lib/listening/coverage.ts). */
export function CoverageGrid({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <details className="rounded-box border border-base-300 p-4" aria-label={title}>
      {/* Closed by default: the yes list answers the question; the reasons are there for whoever asks why. */}
      <summary className="cursor-pointer text-sm"><span className="font-semibold">{title}</span> <span className="text-secondary">· {rows.filter((r) => r.covered).map((r) => r.label).join(", ") || "none yet"}</span></summary>
      <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
        {rows.map((r) => (
          <div key={r.key} className="flex flex-col gap-0.5">
            <dt className="font-semibold"><span aria-hidden="true">{r.covered ? "✓" : "○"}</span> {r.label} <span className="sr-only">{r.covered ? "covered" : "not covered"}</span></dt>
            <dd className="text-secondary">{r.how}{r.state ? <span className="block text-secondary">{r.state}</span> : null}{r.doc ? <a href={r.doc} target="_blank" rel="noreferrer" className="ml-1 underline">source ↗</a> : null}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
