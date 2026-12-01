/*
 * What pressing Make will cost. A take that is already made is reused, so
 * only the lines still to make are charged: a redraw of captions or the end
 * card costs nothing, and the page must say so. Pure; worker-safe.
 */
import type { UgcVideo } from "@/db/schema/ugc";
import { creditsForQuantity, parseCreditRates } from "@/lib/media/credit-rates";
import { estimateSeconds, isPerformed, totalSeconds } from "./rules";
import type { LineStatus } from "./status";

export type UgcEstimate = {
  seconds: number;
  cameraSeconds: number;
  credits: number | null;
  /** Lines whose voice or face take must still be made (and paid for). */
  toMake: number;
};

/** Nothing left to make is free; an unpriced model is unknown (null), never 0. */
function priced(modelKey: string | null, quantity: number, rates: Record<string, number>): number | null {
  if (!modelKey || rates[modelKey] === undefined) return null;
  return quantity > 0 ? creditsForQuantity(modelKey, quantity, rates) : 0;
}

/**
 * Seconds from word counts (an estimate, and labelled one), credits from the
 * deployment's own rates. Unpriced stays null, never 0.
 */
export function estimateUgc(lines: UgcVideo["lines"], voiceModelKey: string | null, performModelKey: string | null, statuses: LineStatus[] = []): UgcEstimate {
  const status = new Map(statuses.map((s) => [s.lineId, s]));
  const voiceDue = lines.filter((l) => status.get(l.id)?.voice !== "done");
  const cameraDue = lines.filter((l) => isPerformed(l) && status.get(l.id)?.camera !== "done");
  // Each clip is billed in whole seconds, so the camera time rounds per line.
  const cameraSeconds = lines.filter((l) => isPerformed(l)).reduce((n, l) => n + estimateSeconds(l.text), 0);
  const rates = parseCreditRates(process.env.AI_MEDIA_CREDIT_RATES_JSON);
  const chars = voiceDue.reduce((n, l) => n + l.text.trim().length, 0);
  const said = priced(voiceModelKey, chars, rates);
  const shown = priced(performModelKey, cameraDue.reduce((n, l) => n + estimateSeconds(l.text), 0), rates);
  const toMake = new Set([...voiceDue, ...cameraDue].map((l) => l.id)).size;
  return { seconds: totalSeconds(lines.map((l) => l.text)), cameraSeconds, credits: said === null || shown === null ? null : Math.ceil(said + shown), toMake };
}
