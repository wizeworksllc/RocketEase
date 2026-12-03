"use client";

/*
 * The right-hand column: what will be made, what it costs, what is left this
 * month, and the one button. When something stops the video, the problem
 * shows here, where the button is, with its one fix.
 */
import { Button } from "@wizeworks/silicaui-react";
import { RaiseCreditsDialog } from "@/components/credits/raise-dialog";
import { useCreditRaise } from "@/components/credits/use-credit-raise";
import { MissingValue } from "@/components/shared/hint";
import { blocks, problemsFor, type Fix, type Problem } from "./problems";
import type { TalkingData } from "./types";
import type { TalkingState } from "./use-talking";

const n = (v: number) => Math.round(v).toLocaleString("en-US");
const Row = ({ k, children }: { k: string; children: React.ReactNode }) => (
  <div className="flex justify-between gap-3 text-sm"><span className="text-secondary">{k}</span><span className="text-right font-semibold">{children}</span></div>
);

/** The month's limit, always in view, with the way to raise it beside it. */
function CreditsBar({ data, onRaise }: { data: TalkingData; onRaise: () => void }) {
  const c = data.credits;
  if (!c) return null;
  const cost = data.estimate.credits ?? 0;
  const usedPct = Math.min(100, (c.used / c.cap) * 100);
  const costPct = Math.min(100 - usedPct, (cost / c.cap) * 100);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between gap-3 text-sm">
        <span className="text-secondary">Credits this month</span>
        <span><span className="font-semibold">{n(c.remaining)}</span> of {n(c.cap)} left · <button type="button" className="inline-block py-1 font-semibold underline" onClick={onRaise}>Raise</button></span>
      </div>
      <div role="img" aria-label={`${n(c.used)} used, this video about ${n(cost)}, limit ${n(c.cap)}`} className="flex h-2 overflow-hidden rounded-full bg-base-200">
        <span className="bg-base-content/40" style={{ width: `${usedPct}%` }} />
        <span className={cost > c.remaining ? "bg-warning" : "bg-base-content"} style={{ width: `${costPct}%` }} />
      </div>
    </div>
  );
}

/** A take already made is reused, so a redraw says it is free instead of quoting the whole video. */
function costLabel(e: TalkingData["estimate"], lines: number): React.ReactNode {
  if (lines === 0) return "nothing to make yet";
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
  const raise = useCreditRaise(data.workspaceId, state.make);
  const onFix = (f: Fix) => {
    if (f === "make") return state.make();
    if (f === "raise") return raise.setOpen(true);
    if (f === "write") return state.write();
    if (stock) { state.setPresenterId(stock.id); if (stock.voice) state.setVoice(stock.voice); }
  };
  const faceLines = state.lines.filter((l) => l.speaker === "presenter" || !l.cutawayAssetId).length;
  const card = state.endCard.on ? data.brandEndCard.totalSeconds : 0;
  return (
    <aside aria-label="Make it" className="flex flex-col gap-3 self-start rounded-box border border-base-300 p-5 xl:sticky xl:top-6">
      <h2 className="text-base font-semibold">Ready to make</h2>
      <Row k="Length">{state.lines.length ? `about ${Math.round(data.estimate.seconds + card)} s` : "no lines yet"}</Row>
      <Row k="Face on screen">{faceLines} {faceLines === 1 ? "line" : "lines"} · about {data.estimate.cameraSeconds} s</Row>
      <Row k="End card">{card ? `${data.brandEndCard.holdSeconds} s · no cost` : "Off"}</Row>
      <Row k="Cost">{costLabel(data.estimate, state.lines.length)}</Row>
      <CreditsBar data={data} onRaise={() => raise.setOpen(true)} />
      {list.map((p) => <ProblemCard key={p.title} p={p} onFix={onFix} pending={state.pending} />)}
      <Button color="primary" size="lg" className="w-full" onClick={state.make} loading={state.pending} disabled={blocks(list)}>Make video</Button>
      <p className="text-sm text-secondary">This takes a few minutes. You can leave this page and come back.</p>
      <p className="text-sm text-secondary">Change one line later and only that line is made again.</p>
      <RaiseCreditsDialog workspaceId={data.workspaceId} open={raise.open} onOpenChange={raise.setOpen} needed={data.estimate.credits} then={{ run: state.make, label: "make video" }} />
    </aside>
  );
}
