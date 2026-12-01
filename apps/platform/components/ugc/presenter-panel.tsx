"use client";

/* Who presents, in which voice, and where the video may be used. */
import Link from "next/link";
import { NativeSelect } from "@wizeworks/silicaui-react";
import type { UgcEditorData } from "./types";
import type { UgcEditorState } from "./use-ugc-editor";

function Faces({ data, state }: { data: UgcEditorData; state: UgcEditorState }) {
  if (data.presenters.length === 0) {
    return (
      <p className="text-sm text-secondary">
        No presenters yet. <Link className="link" href={`/app/${data.workspaceId}/create/ugc/presenters`}>Make one</Link> from a description, or add a real person with their consent.
      </p>
    );
  }
  return (
    <div role="radiogroup" aria-label="Presenter" className="grid grid-cols-3 gap-2">
      {data.presenters.map((p) => {
        const on = state.presenterId === p.id;
        return (
          <button key={p.id} type="button" role="radio" aria-checked={on} disabled={state.rendering} onClick={() => { state.setPresenterId(p.id); if (p.voice) state.setVoice(p.voice); }} className={`flex flex-col rounded-box p-1.5 text-left ${on ? "border-2 border-base-content" : "border border-base-300 hover:border-base-content/40"}`}>
            <span className="mb-1.5 block aspect-9/16 w-full overflow-hidden rounded-field bg-base-200">
              {p.portraitUrl && <img src={p.portraitUrl} alt="" className="h-full w-full object-cover" />}
            </span>
            <span className="truncate text-xs font-semibold">{p.label}</span>
            <span className="text-xs text-secondary">{p.note}</span>
            {!p.usable && <span className="mt-0.5 text-xs text-error">! {p.reason}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function PresenterPanel({ data, state }: { data: UgcEditorData; state: UgcEditorState }) {
  const voiceValue = state.voice.modelKey && state.voice.vendorVoice ? `${state.voice.modelKey}|${state.voice.vendorVoice}` : "";
  return (
    <section className="rounded-box border border-base-300 p-5" aria-label="Presenter">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Presenter</h2>
        <Link className="link text-xs" href={`/app/${data.workspaceId}/create/ugc/presenters`}>Manage presenters</Link>
      </div>
      <Faces data={data} state={state} />
      <label className="mt-4 mb-1.5 block text-xs font-semibold text-secondary" htmlFor="ugc-voice">Voice</label>
      <NativeSelect id="ugc-voice" size="sm" className="w-full" value={voiceValue} disabled={state.rendering} onChange={(e) => {
        const [modelKey, vendorVoice] = e.target.value.split("|");
        state.setVoice({ modelKey: modelKey || null, vendorVoice: vendorVoice || null });
      }}>
        <option value="">Pick a voice</option>
        {data.voices.map((o) => (
          <optgroup key={o.modelKey} label={o.label}>
            {o.voices.map((v) => <option key={v} value={`${o.modelKey}|${v}`}>{v}</option>)}
          </optgroup>
        ))}
      </NativeSelect>
      <label className="mt-4 mb-1.5 block text-xs font-semibold text-secondary" htmlFor="ugc-usage">Use</label>
      <NativeSelect id="ugc-usage" size="sm" className="w-full" value={state.usage} disabled={state.rendering} onChange={(e) => state.setUsage(e.target.value as "organic" | "paid")}>
        <option value="organic">Organic posts</option>
        <option value="paid">Paid ads</option>
      </NativeSelect>
      <p className="mt-1.5 text-xs text-secondary">A real person&apos;s consent says where their face may be used. A synthetic presenter can be used anywhere.</p>
    </section>
  );
}
