"use client";

/*
 * Step 3: the script. Each line is said by the face, or over a picture.
 * "Write it" drafts the lines from step 1; every line stays editable.
 */
import { Button, Textarea } from "@wizeworks/silicaui-react";
import type { UgcLine } from "@/db/schema/ugc";
import { MAX_LINE_CHARS, MAX_LINES } from "@/lib/ugc/rules";
import { Choice } from "../choice";
import { PicturePicker } from "./picture-picker";
import type { TalkingData } from "./types";
import type { TalkingState } from "./use-talking";

const SHOWS = [{ value: "presenter", label: "Face" }, { value: "cutaway", label: "Picture" }];

function Line({ data, state, line, i }: { data: TalkingData; state: TalkingState; line: UgcLine; i: number }) {
  const n = i + 1;
  const locked = state.rendering;
  return (
    <li className="grid grid-cols-[1.5rem_minmax(0,1fr)] items-start gap-3 border-b border-base-200 py-3 last:border-0">
      <span className="pt-2 text-center text-sm text-secondary">{n}</span>
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-start gap-2">
          <Textarea rows={1} className="min-w-0 flex-1 basis-64" maxLength={MAX_LINE_CHARS} value={line.text} disabled={locked} aria-label={`Line ${n}`} placeholder="What is said, the way a person says it." onChange={(e) => state.updateLine(line.id, { text: e.target.value })} />
          <Choice label={`Line ${n} shows`} showLabel={false} value={line.speaker} options={SHOWS} disabled={locked} onChange={(v) => state.updateLine(line.id, { speaker: v as UgcLine["speaker"] })} />
          <div className="flex">
            <button type="button" aria-label={`Move line ${n} up`} disabled={locked || i === 0} onClick={() => state.moveLine(line.id, -1)} className="h-9 w-8 rounded-field text-secondary hover:bg-base-200 disabled:opacity-30">↑</button>
            <button type="button" aria-label={`Move line ${n} down`} disabled={locked || i === state.lines.length - 1} onClick={() => state.moveLine(line.id, 1)} className="h-9 w-8 rounded-field text-secondary hover:bg-base-200 disabled:opacity-30">↓</button>
            <button type="button" aria-label={`Remove line ${n}`} disabled={locked} onClick={() => state.removeLine(line.id)} className="h-9 w-8 rounded-field text-secondary hover:bg-base-200 disabled:opacity-30">✕</button>
          </div>
        </div>
        {line.speaker === "cutaway" && <PicturePicker workspaceId={data.workspaceId} n={n} library={data.library} value={line.cutawayAssetId} disabled={locked} onChange={(id) => state.updateLine(line.id, { cutawayAssetId: id })} />}
      </div>
    </li>
  );
}

export function ScriptSection({ data, state }: { data: TalkingData; state: TalkingState }) {
  const has = state.lines.length > 0;
  const canWrite = data.aiReady && state.brief.product.trim().length >= 3;
  return (
    <section aria-labelledby="mk-script" className="flex flex-col gap-2 rounded-box border border-base-300 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="mk-script" className="text-base font-semibold">3. Script</h2>
        {data.aiReady && <Button size="sm" variant={has ? "outline" : "solid"} color={has ? "neutral" : "primary"} onClick={state.write} loading={state.pending} disabled={state.rendering || !canWrite}>{has ? "Write it again" : "Write it for me"}</Button>}
      </div>
      <p className="text-sm text-secondary">{has ? "Change any line. Each line is said by the face, or over a picture." : data.aiReady ? "We write the lines from step 1. Or add them yourself." : "Add the lines the face says."}</p>
      {has && <ol>{state.lines.map((l, i) => <Line key={l.id} data={data} state={state} line={l} i={i} />)}</ol>}
      <div>
        <button type="button" onClick={state.addLine} disabled={state.rendering || state.lines.length >= MAX_LINES} className="py-1 text-sm underline disabled:opacity-50">+ Add a line</button>
      </div>
    </section>
  );
}
