"use client";

/*
 * Step 1: whose voice, and the release that lets us copy it. A real person
 * who is already a face here brings their release with them; someone new
 * uploads theirs, exactly as for a new face.
 */
import { Input } from "@wizeworks/silicaui-react";
import { Choice } from "../../choice";
import { UploadSlot } from "../../upload-slot";
import type { FaceCard } from "../types";

export type WhoFields = { who: string; person: string; release: string | null; until: string; scope: "both" | "organic" };
export const NEW = "new";

const Check = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="shrink-0"><path d="M20 6 9 17l-5-5" /></svg>;

function Person({ id, name, note, on, pick }: { id: string; name: string; note: string; on: boolean; pick: () => void }) {
  return (
    <label htmlFor={`who-${id}`} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-field px-3.5 py-2.5 ${on ? "border-2 border-neutral" : "border border-base-300"}`}>
      <input id={`who-${id}`} type="radio" name="voice-who" className="size-4.5 shrink-0" checked={on} onChange={pick} />
      <span className="flex flex-col"><span className="text-sm font-semibold">{name}</span><span className="text-sm text-secondary">{note}</span></span>
    </label>
  );
}

type Props = { workspaceId: string; people: FaceCard[]; f: WhoFields; set: (p: Partial<WhoFields>) => void; onReleaseForm: () => void };

export function Who({ workspaceId, people, f, set, onReleaseForm }: Props) {
  const face = people.find((p) => p.id === f.who);
  return (
    <div className="flex flex-col gap-3">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">Whose voice is it?</legend>
        {people.map((p) => <Person key={p.id} id={p.id} name={p.label} note={`Already a face here · ${p.note.charAt(0).toLowerCase()}${p.note.slice(1)}`} on={f.who === p.id} pick={() => set({ who: p.id })} />)}
        <Person id={NEW} name="Someone new" note="Upload their signed release" on={f.who === NEW} pick={() => set({ who: NEW })} />
      </fieldset>
      {face && <p className="flex items-center gap-2 rounded-field border border-base-300 px-3.5 py-3 text-sm"><Check /><span><b>Release on file.</b> {face.label}&apos;s release covers their face and voice. Nothing more to upload.</span></p>}
      {f.who === NEW && (
        <div className="flex flex-col gap-3 rounded-field border border-base-300 p-4">
          <UploadSlot workspaceId={workspaceId} id="voice-release" label="Signed release" hint="PDF or a photo of the signed paper." accept="application/pdf,image/*" onDone={(id) => set({ release: id })} />
          <p className="text-sm">No release yet? <button type="button" className="font-semibold underline" onClick={onReleaseForm}>Get the release form</button></p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5"><label htmlFor="voice-person" className="text-sm font-semibold">Their full name</label><Input id="voice-person" maxLength={200} placeholder="As written on the release" value={f.person} onChange={(e) => set({ person: e.target.value })} /></div>
            <div className="flex flex-col gap-1.5"><label htmlFor="voice-until" className="text-sm font-semibold">Release ends</label><Input id="voice-until" type="date" value={f.until} onChange={(e) => set({ until: e.target.value })} /></div>
          </div>
          <Choice label="They agreed to" value={f.scope} options={[{ value: "both", label: "Posts and ads" }, { value: "organic", label: "Posts only" }]} onChange={(v) => set({ scope: v as WhoFields["scope"] })} />
        </div>
      )}
    </div>
  );
}

/** The first name the script and the window use. */
export const nameOf = (f: WhoFields, people: FaceCard[]) => people.find((p) => p.id === f.who)?.label ?? (f.person.trim().split(/\s+/)[0] || "they");

export const consentReady = (f: WhoFields) => f.who !== NEW || Boolean(f.release && f.person.trim() && f.until);
