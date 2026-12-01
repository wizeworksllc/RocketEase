/*
 * The two raises the window offers, and how they read. Pure, so the wording
 * and the arithmetic are tested without a page.
 */
export type RaiseChoice = { add: number; title: string; note: string };

const n = (v: number) => Math.round(v).toLocaleString("en-US");
const up = (v: number, step: number) => Math.max(step, Math.ceil(v / step) * step);

/** Credits missing for the job on screen; 0 when there is no job or it already fits. */
export const shortBy = (used: number, cap: number, needed: number | null) => (needed ? Math.max(0, used + needed - cap) : 0);

/**
 * First: the smallest round raise that lets this job through (300 when there
 * is no job). Second: a bigger month, at least 1,000.
 */
export function raiseChoices(used: number, cap: number, needed: number | null): RaiseChoice[] {
  const short = shortBy(used, cap, needed);
  const small = needed ? up(short, 100) : 300;
  const big = Math.max(1000, up(small * 3, 500));
  const more = (add: number) => (needed ? Math.floor((cap + add - used - needed) / needed) : 0);
  return [
    { add: small, title: `+${n(small)} credits`, note: needed ? "Enough for this one" : "A little more room this month" },
    { add: big, title: `+${n(big)} credits`, note: needed && more(big) > 0 ? `Enough for this one and about ${n(more(big))} more like it` : "A bigger month" },
  ];
}
