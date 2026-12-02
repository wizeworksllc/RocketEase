/*
 * The voices a person can pick, from the voice-over models this deployment runs.
 *
 * A voice name belongs to one model, so the choice is always the pair. Only
 * stock voices are offered here: they need no consent. A copied voice comes
 * from the voice table (own-voices.ts), never from a free-text field.
 */
import { stockVoicesFor } from "@rocketease/media";
import { modelsAvailableFor } from "@/lib/media/jobs";

export type VoiceOption = { modelKey: string; label: string; voices: string[] };

export function voiceOptions(): VoiceOption[] {
  return modelsAvailableFor("voiceover")
    .map((m) => ({ modelKey: m.key, label: m.label, voices: [...stockVoicesFor(m.key)] }))
    .filter((o) => o.voices.length > 0);
}

type Pair = { modelKey: string; vendorVoice: string };

/** A pair this deployment can speak in — stock, or one of `own` — or null. */
export function validVoice(modelKey: string | null | undefined, vendorVoice: string | null | undefined, own: Pair[] = []): Pair | null {
  if (!modelKey || !vendorVoice) return null;
  if (own.some((o) => o.modelKey === modelKey && o.vendorVoice === vendorVoice)) return { modelKey, vendorVoice };
  const option = voiceOptions().find((o) => o.modelKey === modelKey);
  return option?.voices.includes(vendorVoice) ? { modelKey, vendorVoice } : null;
}

/** The first voice of the best model, for a new video with nothing chosen yet. */
export function defaultVoice(): { modelKey: string; vendorVoice: string } | null {
  const first = voiceOptions()[0];
  return first ? { modelKey: first.modelKey, vendorVoice: first.voices[0] } : null;
}
