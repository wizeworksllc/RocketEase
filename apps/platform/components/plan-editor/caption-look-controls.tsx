"use client";

/*
 * Caption look: style, position, size. Writes `plan.captions.look`; a change
 * stales the render (an assembly, never a new take).
 */
import { CAPTION_LABELS, readCaptionLook } from "@/lib/media/captions/look";
import { CAPTION_POSITIONS, CAPTION_SIZES, CAPTION_STYLES, type CaptionLook } from "@/lib/media/plan/types";

type Props = { look: CaptionLook | undefined; disabled?: boolean; onChange: (look: CaptionLook) => void };

function LookSelect<T extends string>(props: { label: string; value: T; options: readonly T[]; labels: Record<T, string>; disabled?: boolean; onChange: (v: T) => void }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-secondary">
      {props.label}
      <select className="select select-sm" value={props.value} disabled={props.disabled} onChange={(e) => props.onChange(e.target.value as T)}>
        {props.options.map((o) => (
          <option key={o} value={o}>
            {props.labels[o]}
          </option>
        ))}
      </select>
    </label>
  );
}

export function CaptionLookControls({ look, disabled, onChange }: Props) {
  const current = readCaptionLook(look);
  const set = (change: Partial<CaptionLook>) => onChange({ ...current, ...change });
  return (
    <div className="grid grid-cols-3 gap-2">
      <LookSelect label="Style" value={current.style} options={CAPTION_STYLES} labels={CAPTION_LABELS.styles} disabled={disabled} onChange={(style) => set({ style })} />
      <LookSelect label="Position" value={current.position} options={CAPTION_POSITIONS} labels={CAPTION_LABELS.positions} disabled={disabled} onChange={(position) => set({ position })} />
      <LookSelect label="Size" value={current.size} options={CAPTION_SIZES} labels={CAPTION_LABELS.sizes} disabled={disabled} onChange={(size) => set({ size })} />
    </div>
  );
}
