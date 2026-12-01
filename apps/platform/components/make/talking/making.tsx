"use client";

/* While the video is made: one row per line, the last step, and Stop. */
import { Button } from "@wizeworks/silicaui-react";
import type { LineStatus, TakeStatus } from "@/lib/ugc/status";
import type { TalkingData } from "./types";
import type { TalkingState } from "./use-talking";

const short = (t: string) => (t.length > 48 ? `${t.slice(0, 46)}…` : t);

function lineState(s: LineStatus | undefined, face: string): { label: string; done: boolean; failed: boolean } {
  const parts: (TakeStatus | null)[] = [s?.voice ?? "todo", s?.camera ?? null];
  if (parts.includes("failed")) return { label: "Did not work", done: false, failed: true };
  if (parts.every((p) => p === null || p === "done")) return { label: "Ready", done: true, failed: false };
  if (s?.voice !== "done") return { label: "Recording the voice", done: false, failed: false };
  return { label: `${face} is saying it`, done: false, failed: false };
}

export function TalkingMaking({ data, state }: { data: TalkingData; state: TalkingState }) {
  const face = data.faces.find((f) => f.id === data.presenterId)?.label ?? "The face";
  const rows = data.lines.map((l, i) => ({ l, i, s: lineState(data.statuses.find((x) => x.lineId === l.id), face) }));
  const ready = rows.filter((r) => r.s.done).length;
  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <div className="flex aspect-9/16 w-72 flex-col items-center justify-center gap-3 rounded-box bg-neutral p-6 text-center text-neutral-content">
        <span className="loading loading-lg" aria-hidden="true" />
        <span className="font-semibold">{ready} of {rows.length} lines ready</span>
        <span className="text-sm opacity-80">The video plays here when it is done</span>
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <section aria-labelledby="mk-lines" className="rounded-box border border-base-300 p-5">
          <h2 id="mk-lines" className="text-base font-semibold">Each line</h2>
          <ul className="mt-2">
            {rows.map(({ l, i, s }) => (
              <li key={l.id} className="flex items-center justify-between gap-3 border-b border-base-200 py-2.5 last:border-0">
                <span className="min-w-0 truncate text-sm">{i + 1} · {l.speaker === "cutaway" && l.cutawayAssetId ? "Picture" : face}: “{short(l.text)}”</span>
                <span className={`flex shrink-0 items-center gap-1.5 text-sm ${s.failed ? "text-error" : s.done ? "text-success" : "text-secondary"}`}><span aria-hidden="true">{s.failed ? "✕" : s.done ? "✓" : "◌"}</span>{s.label}</span>
              </li>
            ))}
            <li className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span>Put it all together and add captions</span>
              <span className="text-secondary">{ready === rows.length ? "Working" : "Next"}</span>
            </li>
          </ul>
        </section>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" color="neutral" onClick={state.stop} loading={state.pending}>Stop</Button>
          <span className="text-sm text-secondary">Stopping keeps the lines already made. You are not charged again for them.</span>
        </div>
      </div>
    </div>
  );
}
