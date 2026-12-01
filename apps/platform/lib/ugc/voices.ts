/*
 * The voices a person can pick, from the voice-over models this deployment runs.
 *
 * A voice name belongs to one model, so the choice is always the pair. Only
 * stock voices are offered: they need no consent. A cloned voice is a later,
 * owner-only step through the voice table, never a free-text field here.
 */
import { stockVoicesFor } from "@rocketease/media";
import { modelsAvailableFor } from "@/lib/media/jobs";

export type VoiceOption = { modelKey: string; label: string; voices: string[] };

export function voiceOptions(): VoiceOption[] {
  return modelsAvailableFor("voiceover")
    .map((m) => ({ modelKey: m.key, label: m.label, voices: [...stockVoicesFor(m.key)] }))
    .filter((o) => o.voices.length > 0);
}

/** A pair this deployment can actually speak in, or null. */
export function validVoice(modelKey: string | null | undefined, vendorVoice: string | null | undefined): { modelKey: string; vendorVoice: string } | null {
  if (!modelKey || !vendorVoice) return null;
  const option = voiceOptions().find((o) => o.modelKey === modelKey);
  return option?.voices.includes(vendorVoice) ? { modelKey, vendorVoice } : null;
}

/** The first voice of the best model, for a new video with nothing chosen yet. */
export function defaultVoice(): { modelKey: string; vendorVoice: string } | null {
  const first = voiceOptions()[0];
  return first ? { modelKey: first.modelKey, vendorVoice: first.voices[0] } : null;
}
