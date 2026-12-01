"use client";

/*
 * Length, cost and the one spend button. The price shows before the click;
 * an unpriced model says so rather than showing 0.
 */
import { Button } from "@wizeworks/silicaui-react";
import { MissingValue } from "@/components/shared/hint";
import { isPerformed, estimateSeconds, totalSeconds } from "@/lib/ugc/rules";
import type { UgcEditorData } from "./types";
import type { UgcEditorState } from "./use-ugc-editor";

const Row = ({ k, children }: { k: string; children: React.ReactNode }) => (
  <div className="flex justify-between gap-3 text-sm"><span>{k}</span><span className="font-semibold tabular-nums">{children}</span></div>
);

export function MakePanel({ data, state }: { data: UgcEditorData; state: UgcEditorState }) {
  const seconds = totalSeconds(state.lines.map((l) => l.text));
  const camera = state.lines.filter((l) => isPerformed(l));
  const cameraSeconds = camera.reduce((n, l) => n + estimateSeconds(l.text), 0);
  const face = data.presenters.find((p) => p.id === state.presenterId);
  const blocker = !data.canPerform ? "No presenter model is set up in this deployment." : !face ? "Pick a presenter." : !face.usable ? face.reason : !state.voice.vendorVoice ? "Pick a voice." : state.issues[0] ?? null;

  return (
    <section className="rounded-box border border-base-300 p-5" aria-label="Make the video">
      <h2 className="mb-3 text-base font-semibold">Make the video</h2>
      <div className="flex flex-col gap-1.5">
        <Row k="Length">about {seconds} s</Row>
        <Row k="On camera">{camera.length} {camera.length === 1 ? "line" : "lines"} · about {cameraSeconds} s</Row>
        <Row k="Estimated cost">
          {data.estimate.credits === null ? <MissingValue reason="This model has no credit rate yet." /> : `about ${data.estimate.credits} credits`}
        </Row>
      </div>
      <p className="mt-2 text-xs text-secondary">
        The estimate is for the saved script. Each take is charged once: lines you have not changed are reused, not paid for again.
      </p>
      {blocker && !state.rendering && <p className="mt-3 text-sm text-error">! {blocker}</p>}
      {state.rendering ? (
        <Button className="mt-4 w-full" onClick={state.stop} disabled={state.pending}>Stop</Button>
      ) : (
        <Button color="primary" className="mt-4 w-full" onClick={state.make} disabled={state.pending || !!blocker}>
          {data.cut ? "Make it again" : "Make video"}
        </Button>
      )}
      {state.rendering && <p className="mt-2 text-xs text-secondary">Stop ends the video here. Takes already being made still finish and are kept for next time.</p>}
    </section>
  );
}
