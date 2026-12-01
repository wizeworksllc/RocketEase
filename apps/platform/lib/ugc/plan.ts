/*
 * A finished set of takes, as an AdPlan the plan editor already knows.
 *
 * Pure. Every shot carries its EXACT length (trimDurationMs from the probe),
 * because asset durations are whole seconds and a cut built from rounded
 * seconds would drift against the caption track by up to half a second a line.
 */
import { DEFAULT_AUDIO, DEFAULT_CAPTION_LOOK, PLAN_VERSION, type AdPlan, type Shot } from "@/lib/media/plan/types";
import type { UgcCaptions } from "@/db/schema/ugc";
import { UGC_PLACEMENTS } from "./rules";

export type CutShot = { lineId: string; text: string; assetId: string; ms: number; onCamera: boolean };

export function buildUgcPlan(input: { title: string; shots: CutShot[]; captionSourceAssetId: string | null; language: string; captions?: UgcCaptions | null; endCard?: { cta?: string } | null }): AdPlan {
  const captions = input.captions ?? { on: true, look: DEFAULT_CAPTION_LOOK };
  const shots: Shot[] = input.shots.map((c) => ({
    id: `ugc-${c.lineId}`,
    jobKind: c.onCamera ? "performance" : "broll",
    direction: c.text,
    references: { product: [], style: [], talent: [] },
    assetId: c.assetId,
    trimStartMs: 0,
    trimDurationMs: c.ms,
  }));
  return {
    version: PLAN_VERSION,
    objective: "awareness",
    title: input.title,
    placements: [...UGC_PLACEMENTS],
    // The opening line IS the hook: UGC wins or loses in its first sentence.
    hook: input.shots[0]?.text ?? "",
    shots,
    // Native-looking on purpose: no composited type. The captions carry the words.
    overlays: [],
    variants: [],
    renders: [],
    acceptances: [],
    audio: { ...DEFAULT_AUDIO },
    captions: { burnIn: captions.on, look: captions.look, language: input.language, ...(input.captionSourceAssetId ? { sourceAssetId: input.captionSourceAssetId } : {}) },
    ...(input.endCard ? { endCard: input.endCard } : {}),
  };
}

/** Total length of the cut, for the page and for the 60-second placements. */
export const cutSeconds = (shots: CutShot[]) => shots.reduce((n, s) => n + s.ms, 0) / 1000;
