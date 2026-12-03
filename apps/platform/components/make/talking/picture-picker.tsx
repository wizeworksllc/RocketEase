"use client";

/*
 * What shows while a "Picture" line is said: thumbnails from the library,
 * newest first, plus an upload right here. With nothing picked, the face
 * says the line instead, so no line is ever silent.
 */
import { useUploads } from "@/components/library/use-uploads";
import type { LibraryPick } from "./types";

type Props = { workspaceId: string; n: number; library: LibraryPick[]; value: string | undefined; disabled: boolean; onChange: (id: string | undefined) => void };

function Thumb({ pick, on, disabled, onPick }: { pick: LibraryPick; on: boolean; disabled: boolean; onPick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={on} aria-label={pick.fileName} title={pick.fileName} disabled={disabled} onClick={onPick} className={`h-20 w-14 shrink-0 overflow-hidden rounded-field bg-base-200 ${on ? "ring-2 ring-neutral ring-offset-2" : "opacity-90 hover:opacity-100"}`}>
      {pick.url && pick.kind === "image" && <img src={pick.url} alt="" className="h-full w-full object-cover" />}
      {pick.url && pick.kind === "video" && <video src={pick.url} muted playsInline preload="metadata" className="h-full w-full object-cover" />}
    </button>
  );
}

export function PicturePicker({ workspaceId, n, library, value, disabled, onChange }: Props) {
  const { uploads, uploadFiles } = useUploads(workspaceId, (id) => onChange(id));
  const busy = uploads.some((u) => u.status === "uploading" || u.status === "processing");
  return (
    <div className="flex flex-col gap-1.5">
      <div role="radiogroup" aria-label={`Picture for line ${n}`} className="relative flex gap-2 overflow-x-auto pb-1">
        <label className={`flex h-20 w-14 shrink-0 cursor-pointer flex-col items-center justify-center rounded-field border border-dashed border-base-300 text-xs ${disabled ? "opacity-50" : "hover:border-base-content/40"}`}>
          <span aria-hidden="true" className="text-lg">+</span>{busy ? "…" : "Upload"}
          <input type="file" accept="image/*,video/*" className="sr-only" disabled={disabled} onChange={(e) => e.target.files && void uploadFiles(e.target.files)} />
        </label>
        {library.map((p) => <Thumb key={p.id} pick={p} on={p.id === value} disabled={disabled} onPick={() => onChange(p.id)} />)}
      </div>
      <span className="text-xs text-secondary">
        {library.length === 0 ? "Upload a screenshot or a screen recording." : value ? "A picture gets a slow push-in. A clip loops if the line is longer." : "Pick one, or the face says this line."}
      </span>
    </div>
  );
}
