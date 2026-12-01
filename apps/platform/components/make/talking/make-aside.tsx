"use client";

/*
 * The right-hand column: what will be made, what it costs, what is left this
 * month, and the one button. When something stops the video, the problem
 * shows here, where the button is, with its one fix.
 */
import { Button } from "@wizeworks/silicaui-react";
import { MissingValue } from "@/components/shared/hint";
import { blocks, problemsFor, type Fix, type Problem } from "./problems";
import type { TalkingData } from "./types";
import type { TalkingState } from "./use-talking";

const n = (v: number) => Math.round(v).toLocaleString("en-US");
const Row = ({ k, children }: { k: string; children: React.ReactNode }) => (
  <div className="flex justify-between gap-3 text-sm"><span className="text-secondary">{k}</span><span className="text-right font-semibold">{children}</span></div>
);

function CreditsBar({ data }: { data: TalkingData }) {
  const c = data.credits;
  const cost = data.estimate.credits;
  if (!c || cost === null) return null;
  const after = c.allowance - c.used - cost;
  const label = after >= 0 ? `After this video: ${n(after)} of ${n(c.allowance)} credits left this month` : `This video goes ${n(-after)} credits past this month's ${n(c.allowance)}`;
  const usedPct = Math.min(100, (c.used / c.allowance) * 100);
  const costPct = Math.min(100 - usedPct, (cost / c.allowance) * 100);
  return (
    <div className="flex flex-col gap-1.5">
      <div role="img" aria-label={label} className="flex h-2 overflow-hidden rounded-full bg-base-200">
        <span className="bg-base-content/40" style={{ width: `${usedPct}%` }} />
        <span className="bg-base-content" style={{ width: `${costPct}%` }} />
      </div>
      <span className="text-xs text-secondary">{label}</span>
    </div>
  );
}

/** A take already made is reused, so a redraw says it is free instead of quoting the whole video. */
function costLabel(e: TalkingData["estimate"]): React.ReactNode {
  if (e.credits === null) return <MissingValue reason="This deployment has no credit rate for these models yet." />;
  if (e.toMake === 0) return "no cost · every line is made";
  return `about ${n(e.credits)} credits`;
}

function ProblemCard({ p, onFix, pending }: { p: Problem; onFix: (f: Fix) => void; pending: boolean }) {
  return (
    <div role="alert" className="flex flex-col gap-1.5 rounded-box border border-base-300 p-3">
      <span className={`flex items-center gap-1.5 text-sm font-semibold ${p.tone === "error" ? "text-error" : "text-warning"}`}><span aria-hidden="true">{p.tone === "error" ? "✕" : "!"}</span>{p.title}</span>
      <span className="text-sm">{p.body}</span>
      {p.fix && <Button size="sm" color="primary" className="self-start" loading={pending} onClick={() => onFix(p.fix!.action)}>{p.fix.label}</Button>}
    </div>
  );
}

export function MakeAside({ data, state }: { data: TalkingData; state: TalkingState }) {
  const face = data.faces.find((f) => f.id === state.presenterId) ?? null;
  const list = problemsFor({
    lines: state.lines, issues: state.issues, face, hasVoice: Boolean(state.voice.modelKey && state.voice.vendorVoice), canPerform: data.canPerform,
    estimateCredits: data.estimate.credits, credits: data.credits, failed: data.state === "failed" ? data.error : null, statuses: data.statuses, aiReady: data.aiReady,
  });
  const stock = data.faces.find((f) => f.stockKey === "sam" && f.usable);
  const onFix = (f: Fix) => {
    if (f === "make") return state.make();
    if (f === "write") return state.write();
    if (stock) { state.setPresenterId(stock.id); if (stock.voice) state.setVoice(stock.voice); }
  };
  const faceLines = state.lines.filter((l) => l.speaker === "presenter" || !l.cutawayAssetId).length;
  const card = state.endCard.on ? data.brandEndCard.totalSeconds : 0;
  return (
    <aside aria-label="Make it" className="flex flex-col gap-3 self-start rounded-box border border-base-300 p-5 xl:sticky xl:top-6">
      <h2 className="text-base font-semibold">Ready to make</h2>
      <Row k="Length">about {Math.round(data.estimate.seconds + card)} s</Row>
      <Row k="Face on screen">{faceLines} {faceLines === 1 ? "line" : "lines"} · about {data.estimate.cameraSeconds} s</Row>
      <Row k="End card">{card ? `${data.brandEndCard.holdSeconds} s · no cost` : "Off"}</Row>
      <Row k="Cost">{costLabel(data.estimate)}</Row>
      <CreditsBar data={data} />
      {list.map((p) => <ProblemCard key={p.title} p={p} onFix={onFix} pending={state.pending} />)}
      <Button color="primary" size="lg" className="w-full" onClick={state.make} loading={state.pending} disabled={blocks(list)}>Make video</Button>
      <p className="text-sm text-secondary">This takes a few minutes. You can leave this page and come back.</p>
      <p className="text-sm text-secondary">Change one line later and only that line is made again.</p>
    </aside>
  );
}
