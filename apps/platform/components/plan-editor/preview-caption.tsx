"use client";

/*
 * The caption layer of the preview: the plan's look, approximated in CSS and
 * placed against the same safe zone the burn-in uses.
 */
import type { RenderSpec } from "@/lib/media/compose/spec";
import { readCaptionLook } from "@/lib/media/captions/look";
import type { CaptionLook, CaptionSize } from "@/lib/media/plan/types";

const SIZE: Record<CaptionSize, string> = { small: "text-xs", medium: "text-sm", large: "text-base" };

type Props = { text: string; look: CaptionLook | undefined; spec: RenderSpec; scale: number };

export function PreviewCaption({ text, look, spec, scale }: Props) {
  const l = readCaptionLook(look);
  const bottomInset = (spec.canvas.height - spec.safe.y - spec.safe.height) * scale + 8;
  const place =
    l.position === "top" ? { top: spec.safe.y * scale + 8 } : l.position === "bottom" ? { bottom: bottomInset } : { top: 0, bottom: 0 };
  const face = l.style === "clean" ? "bg-black/60 font-normal" : "bg-black/80 font-bold uppercase";
  return (
    <div className="pointer-events-none absolute inset-x-0 flex items-center justify-center" style={place}>
      <span className={`max-w-11/12 rounded-field px-2 py-1 text-center text-white ${SIZE[l.size]} ${face}`}>{text}</span>
    </div>
  );
}
