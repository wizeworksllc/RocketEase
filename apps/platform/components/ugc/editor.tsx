"use client";

/* The UGC video editor (M12.8): script on the left, presenter and result on the right. */
import { Button, Input } from "@wizeworks/silicaui-react";
import { MAX_LINES } from "@/lib/ugc/rules";
import { DraftPanel } from "./draft-panel";
import { LineRow } from "./line-row";
import { MakePanel } from "./make-panel";
import { PresenterPanel } from "./presenter-panel";
import { ResultPanel } from "./result-panel";
import type { UgcEditorData } from "./types";
import { useUgcEditor, type UgcEditorState } from "./use-ugc-editor";

function Script({ data, state }: { data: UgcEditorData; state: UgcEditorState }) {
  return (
    <section className="rounded-box border border-base-300 p-5" aria-label="Script">
      <h2 className="text-base font-semibold">Script</h2>
      <p className="mt-1 text-xs text-secondary">On camera: the presenter says it. Cutaway: a picture or clip from your library shows while the line is said.</p>
      {state.lines.length === 0 && <p className="mt-3 text-sm text-secondary">No lines yet. Draft them with AI above, or add a line.</p>}
      <ol className="mt-3 flex flex-col gap-2.5">
        {state.lines.map((line, i) => (
          <LineRow key={line.id} line={line} index={i} count={state.lines.length} library={data.library} status={state.dirty ? undefined : data.statuses.find((s) => s.lineId === line.id)} locked={state.rendering} onChange={(p) => state.updateLine(line.id, p)} onMove={(d) => state.moveLine(line.id, d)} onRemove={() => state.removeLine(line.id)} />
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button size="sm" onClick={state.addLine} disabled={state.rendering || state.lines.length >= MAX_LINES}>+ Add line</Button>
        <span className="text-xs text-secondary">{MAX_LINES} lines at most · under 60 seconds in total</span>
      </div>
    </section>
  );
}

export function UgcEditor({ data }: { data: UgcEditorData }) {
  const state = useUgcEditor(data);
  const status = data.state === "rendering" ? "being made" : data.state === "ready" ? "made" : data.state === "failed" ? "stopped" : "not made yet";
  return (
    <div className="mx-auto w-full max-w-360 px-6 py-6">
      <header className="mb-6 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-secondary">Create › UGC videos</p>
          <Input aria-label="Video title" className="mt-1 w-full max-w-2xl text-xl font-semibold" maxLength={120} value={state.title} disabled={state.rendering} onChange={(e) => state.setTitle(e.target.value)} />
          <p className="mt-1 text-sm text-secondary">UGC video · {state.lines.length} {state.lines.length === 1 ? "line" : "lines"} · {status}{state.dirty ? " · unsaved changes" : ""}</p>
        </div>
        <Button onClick={state.save} disabled={state.pending || state.rendering || !state.dirty}>Save</Button>
      </header>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <DraftPanel data={data} state={state} />
          <Script data={data} state={state} />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <PresenterPanel data={data} state={state} />
          <MakePanel data={data} state={state} />
          <ResultPanel data={data} />
        </div>
      </div>
    </div>
  );
}
