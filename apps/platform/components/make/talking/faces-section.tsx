"use client";

/*
 * Step 2: who says it. Faces are pictures, not file names: ready-made ones
 * first, then the workspace's own, then "Add a face". Picking a face also
 * picks its voice; the voice can still be changed.
 */
import { AddFaceDialog } from "./add-face-dialog";
import { VoicePicker } from "./voice-picker";
import type { FaceCard, TalkingData } from "./types";
import type { TalkingState } from "./use-talking";

function Face({ face, on, disabled, onPick }: { face: FaceCard; on: boolean; disabled: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      disabled={disabled || !face.usable}
      onClick={onPick}
      title={face.usable ? undefined : face.reason}
      className={`flex w-28 flex-col items-center gap-1 rounded-box border p-2 text-center disabled:opacity-60 ${on ? "border-2 border-neutral" : "border-base-300 hover:border-base-content/40"}`}
    >
      <span className="block h-32 w-full overflow-hidden rounded-field bg-base-200">
        {face.portraitUrl && <img src={face.portraitUrl} alt={`${face.label}, ${face.note.toLowerCase()}`} className="h-full w-full object-cover" />}
      </span>
      <span className="text-sm font-semibold">{face.label}</span>
      <span className="text-xs text-secondary">{face.usable ? face.note : "Can't be used now"}</span>
    </button>
  );
}

export function FacesSection({ data, state }: { data: TalkingData; state: TalkingState }) {
  const pick = (f: FaceCard) => {
    state.setPresenterId(f.id);
    if (f.voice) state.setVoice(f.voice);
  };
  const chosen = data.faces.find((f) => f.id === state.presenterId);
  return (
    <section aria-labelledby="mk-faces" className="flex flex-col gap-3 rounded-box border border-base-300 p-5">
      <h2 id="mk-faces" className="text-base font-semibold">2. Who says it?</h2>
      <div role="radiogroup" aria-label="Face" className="flex flex-wrap gap-3">
        {data.faces.map((f) => <Face key={f.id} face={f} on={f.id === state.presenterId} disabled={state.rendering} onPick={() => pick(f)} />)}
        <AddFaceDialog workspaceId={data.workspaceId} isOwner={data.isOwner} disabled={state.rendering} />
      </div>
      {chosen && !chosen.usable && <p className="text-sm text-error" role="alert">{chosen.reason}</p>}
      <VoicePicker data={data} state={state} />
    </section>
  );
}
