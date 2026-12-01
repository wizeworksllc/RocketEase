"use client";

/*
 * Pick what shows during a cutaway line: a picture or clip from the library.
 * A still gets a slow push-in; a clip loops if the line outlasts it. With
 * nothing picked, the presenter says the line on camera instead.
 */
import { NativeSelect } from "@wizeworks/silicaui-react";
import type { LibraryPick } from "./types";

export function CutawayPicker({ library, value, disabled, onChange }: { library: LibraryPick[]; value: string | undefined; disabled: boolean; onChange: (id: string | undefined) => void }) {
  const picked = library.find((a) => a.id === value);
  return (
    <div className="flex items-center gap-2 rounded-field border border-dashed border-base-300 p-2">
      <div className="h-16 w-9 shrink-0 overflow-hidden rounded-field bg-base-200">
        {picked?.url && picked.kind === "image" && <img src={picked.url} alt="" className="h-full w-full object-cover" />}
        {picked?.url && picked.kind === "video" && <video src={picked.url} muted playsInline preload="metadata" className="h-full w-full object-cover" />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <NativeSelect size="sm" value={value ?? ""} disabled={disabled} aria-label="Picture or clip for this line" onChange={(e) => onChange(e.target.value || undefined)}>
          <option value="">Nothing picked: said on camera</option>
          {library.map((a) => (
            <option key={a.id} value={a.id}>{a.kind === "video" ? "Clip" : "Picture"} · {a.fileName}</option>
          ))}
        </NativeSelect>
        <span className="text-xs text-secondary">
          {library.length === 0 ? "Your library has no pictures or clips yet. Upload screenshots or screen recordings in Content." : picked?.kind === "image" ? "A still: a slow push-in while the line is said." : picked ? "A clip: it loops if the line is longer." : "Pick a screenshot or a screen recording."}
        </span>
      </div>
    </div>
  );
}
