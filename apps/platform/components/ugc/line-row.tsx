"use client";

/*
 * One line of the script: what is said, and whether the presenter says it on
 * camera or a library picture shows while it is said.
 */
import { Textarea } from "@wizeworks/silicaui-react";
import type { UgcLine } from "@/db/schema/ugc";
import { estimateSeconds, MAX_LINE_CHARS } from "@/lib/ugc/rules";
import { CutawayPicker } from "./cutaway-picker";
import { TakeChip } from "./take-chip";
import type { LibraryPick } from "./types";
import type { LineStatus } from "@/lib/ugc/status";

type Props = {
  line: UgcLine;
  index: number;
  count: number;
  library: LibraryPick[];
  status: LineStatus | undefined;
  locked: boolean;
  onChange: (patch: Partial<UgcLine>) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
};

const SPEAKERS = [
  { value: "presenter", label: "On camera" },
  { value: "cutaway", label: "Cutaway" },
] as const;

function Speaker({ value, disabled, onChange, n }: { value: UgcLine["speaker"]; disabled: boolean; onChange: (v: UgcLine["speaker"]) => void; n: number }) {
  return (
    <div role="radiogroup" aria-label={`Line ${n}: who is on screen`} className="grid grid-cols-2 overflow-hidden rounded-field border border-base-300 text-xs font-semibold">
      {SPEAKERS.map((s) => (
        <button key={s.value} type="button" role="radio" aria-checked={value === s.value} disabled={disabled} onClick={() => onChange(s.value)} className={`px-2 py-1.5 ${value === s.value ? "bg-neutral text-neutral-content" : "bg-base-100 hover:bg-base-200"}`}>
          {s.label}
        </button>
      ))}
    </div>
  );
}

const IconButton = ({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled: boolean; children: React.ReactNode }) => (
  <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className="flex h-7 w-7 items-center justify-center rounded-field text-secondary hover:bg-base-200 disabled:opacity-40">{children}</button>
);

export function LineRow({ line, index, count, library, status, locked, onChange, onMove, onRemove }: Props) {
  const n = index + 1;
  const tag = index === 0 ? "Hook" : index === count - 1 && count > 1 ? "Call to action" : null;
  return (
    <li className="grid grid-cols-[24px_minmax(0,1fr)] gap-3 rounded-box border border-base-300 p-3 md:grid-cols-[24px_minmax(0,1fr)_152px]">
      <span className="pt-2 text-center text-xs text-secondary">{n}</span>
      <div className="flex min-w-0 flex-col gap-1.5">
        <Textarea rows={2} className="w-full text-sm" maxLength={MAX_LINE_CHARS} value={line.text} disabled={locked} aria-label={`Line ${n}`} placeholder="What is said, in the words a person would use." onChange={(e) => onChange({ text: e.target.value })} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-secondary">
          <span>about {estimateSeconds(line.text)} s</span>
          {tag && <span>{tag}</span>}
          {status && <TakeChip label="Voice" status={status.voice} />}
          {status?.camera && <TakeChip label="On camera" status={status.camera} />}
        </div>
        {line.speaker === "cutaway" && <CutawayPicker library={library} value={line.cutawayAssetId} disabled={locked} onChange={(id) => onChange({ cutawayAssetId: id })} />}
      </div>
      <div className="col-start-2 flex items-start gap-1 md:col-start-auto md:flex-col md:items-stretch">
        <Speaker n={n} value={line.speaker} disabled={locked} onChange={(speaker) => onChange({ speaker })} />
        <div className="flex justify-end gap-0.5">
          <IconButton label={`Move line ${n} up`} disabled={locked || index === 0} onClick={() => onMove(-1)}>↑</IconButton>
          <IconButton label={`Move line ${n} down`} disabled={locked || index === count - 1} onClick={() => onMove(1)}>↓</IconButton>
          <IconButton label={`Remove line ${n}`} disabled={locked} onClick={onRemove}>✕</IconButton>
        </div>
      </div>
    </li>
  );
}
