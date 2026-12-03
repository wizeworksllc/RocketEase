"use client";

/*
 * The voice row under "Who says it?": people's own voices first, then a few
 * ready-made ones, the rest behind "More ready-made voices", and "Add a voice".
 * A chip with a sample has a play button; a ready-made voice has no stored
 * sample, so it has none.
 */
import { useRef } from "react";
import { NativeSelect } from "@wizeworks/silicaui-react";
import { AddVoiceDialog } from "./add-voice/dialog";
import type { TalkingData } from "./types";
import type { TalkingState } from "./use-talking";

const SHOWN_STOCK = 4;
type Chip = { modelKey: string; vendorVoice: string; name: string; own: boolean; sampleUrl: string | null };

function chips(data: TalkingData): { shown: Chip[]; more: Chip[] } {
  const many = data.voices.length > 1;
  const own = data.ownVoices.map((v) => ({ modelKey: v.modelKey, vendorVoice: v.vendorVoice, name: v.label, own: true, sampleUrl: v.sampleUrl }));
  const stock = data.voices.flatMap((o) => o.voices.map((v) => ({ modelKey: o.modelKey, vendorVoice: v, name: many ? `${v} · ${o.label}` : v, own: false, sampleUrl: null })));
  return { shown: [...own, ...stock.slice(0, SHOWN_STOCK)], more: stock.slice(SHOWN_STOCK) };
}

function Play({ url, name }: { url: string; name: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  return (
    <>
      <button type="button" aria-label={`Play ${name}`} onClick={() => { void audio.current?.play(); }} className="flex h-7 w-7 items-center justify-center rounded-full border border-base-300 hover:border-base-content">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>
      </button>
      <audio ref={audio} src={url} preload="none" />
    </>
  );
}

function VoiceChip({ c, on, disabled, pick }: { c: Chip; on: boolean; disabled: boolean; pick: () => void }) {
  return (
    <span className={`inline-flex h-11 items-center gap-2 rounded-full pr-3.5 ${c.sampleUrl ? "pl-2" : "pl-3.5"} ${on ? "border-2 border-neutral" : "border border-base-300"}`}>
      {c.sampleUrl && <Play url={c.sampleUrl} name={c.name} />}
      <button type="button" role="radio" aria-checked={on} disabled={disabled} onClick={pick} className="flex items-center self-stretch text-sm font-semibold disabled:opacity-60">{c.name}</button>
      {c.own && <span className="rounded-full border border-base-300 px-2 text-xs">Their own voice</span>}
    </span>
  );
}

export function VoicePicker({ data, state }: { data: TalkingData; state: TalkingState }) {
  const { shown, more } = chips(data);
  const value = `${state.voice.modelKey ?? ""}|${state.voice.vendorVoice ?? ""}`;
  const isOn = (c: Chip) => value === `${c.modelKey}|${c.vendorVoice}`;
  const pick = (c: Pick<Chip, "modelKey" | "vendorVoice">) => state.setVoice({ modelKey: c.modelKey, vendorVoice: c.vendorVoice });
  const inMore = more.some(isOn);
  const face = data.faces.find((f) => f.id === state.presenterId);
  const facesVoice = face?.voice && value === `${face.voice.modelKey}|${face.voice.vendorVoice}`;
  return (
    <div className="flex flex-col gap-2 border-t border-base-300 pt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">Voice</h3>
        {facesVoice && <span className="text-sm text-secondary">{face.label}&apos;s voice is picked</span>}
      </div>
      <div role="radiogroup" aria-label="Voice" className="flex flex-wrap gap-2">
        {shown.map((c) => <VoiceChip key={`${c.modelKey}|${c.vendorVoice}`} c={c} on={isOn(c)} disabled={state.rendering} pick={() => pick(c)} />)}
        {data.canCopyVoice && <AddVoiceDialog data={data} disabled={state.rendering} onUse={pick} />}
      </div>
      {more.length > 0 && (
        <details open={inMore} className="text-sm">
          <summary className="cursor-pointer font-semibold">More ready-made voices ({more.length})</summary>
          <label htmlFor="mk-more-voice" className="sr-only">Ready-made voice</label>
          <NativeSelect id="mk-more-voice" size="sm" className="mt-2" value={inMore ? value : ""} disabled={state.rendering} onChange={(e) => { const [modelKey, vendorVoice] = e.target.value.split("|"); if (vendorVoice) pick({ modelKey, vendorVoice }); }}>
            {!inMore && <option value="">Pick a voice</option>}
            {more.map((c) => <option key={`${c.modelKey}|${c.vendorVoice}`} value={`${c.modelKey}|${c.vendorVoice}`}>{c.name}</option>)}
          </NativeSelect>
        </details>
      )}
    </div>
  );
}
