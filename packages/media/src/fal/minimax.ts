/*
 * MiniMax on fal: copy a real person's voice, then speak with the copy.
 *
 * Read off the model pages and their OpenAPI schemas on 2026-12-02:
 * - voice-clone: $1.50 per copy; the sample must be at least 10 seconds; it
 *   returns `custom_voice_id`. The copy is DELETED unless it speaks through a
 *   TTS endpoint within 7 days, so the platform makes a test line at once.
 * - minimax-tts/text-to-speech: $0.10 per 1,000 characters, up to 5,000 a
 *   request; `voice_setting.custom_voice_id` overrides the stock voice.
 *   (speech-02-hd and the newer speech endpoints take NO custom voice.)
 * Consent is ours to check: neither page states any.
 */
import type { ModelDescriptor } from "../io";
import { MediaError } from "../types";
import { roleDataUri, type FalRequest } from "./request";

const CLONE_ID = "fal-ai/minimax/voice-clone";
const TTS_ID = "fal-ai/minimax-tts/text-to-speech";
const page = (id: string) => `https://fal.ai/models/${id}`;
const MAX_CHARACTERS = 5000;

/** Shortest sample the vendor accepts, from its own field description. */
export const MIN_CLONE_SAMPLE_SECONDS = 10;

const terms = (id: string) => ({ commercialUse: true, indemnity: null, trainingOptOut: null, sourceUrl: page(id) });

export const MINIMAX_MODELS: ModelDescriptor[] = [
  {
    key: "fal-minimax-voice-clone",
    adapter: "fal",
    vendorModelId: CLONE_ID,
    label: "MiniMax voice copy",
    kind: "audio",
    jobs: ["voice_clone"],
    io: {
      inputs: { text: false, referenceAudio: { max: 1 } },
      outputs: { container: "json", resolutions: [], aspects: [], audio: "none", count: { min: 1, max: 1 }, delivery: "url" },
    },
    cost: { unit: "renders", amountUsd: 1.5, verified: true, sourceUrl: page(CLONE_ID) },
    provenance: { c2pa: false, watermark: null },
    terms: terms(CLONE_ID),
    checkedAt: "2026-12-02",
  },
  {
    key: "fal-minimax-tts",
    adapter: "fal",
    vendorModelId: TTS_ID,
    label: "MiniMax speech",
    kind: "audio",
    jobs: ["voiceover"],
    io: {
      inputs: { text: true },
      outputs: { container: "mp3", resolutions: [], aspects: [], audio: "separate", count: { min: 1, max: 1 }, delivery: "url", urlTtlSeconds: 86_400 },
    },
    cost: { unit: "characters", amountUsd: 0.0001, verified: true, sourceUrl: page(TTS_ID) },
    provenance: { c2pa: false, watermark: null },
    terms: terms(TTS_ID),
    checkedAt: "2026-12-02",
  },
];

export const MINIMAX_REQUESTS: Record<string, FalRequest> = {
  "fal-minimax-voice-clone": (m, s) => {
    const audio = roleDataUri(s, "speech");
    if (!audio) throw new MediaError(`${m.label} needs a recording of the person talking.`, { category: "validation" });
    // No preview text: the platform's own test line is what keeps the copy.
    return { audio_url: audio, text: null, noise_reduction: true, need_volume_normalization: true };
  },
  "fal-minimax-tts": (m, s) => {
    const text = s.prompt.trim();
    if (!text) throw new MediaError("There is no script to read.", { category: "validation" });
    if (text.length > MAX_CHARACTERS) {
      throw new MediaError(`${m.label} reads up to ${MAX_CHARACTERS} characters at a time. This script is ${text.length}.`, { category: "validation" });
    }
    if (!s.vendorVoice) throw new MediaError(`${m.label} speaks only in a copied voice, and none was given.`, { category: "validation" });
    return {
      text,
      voice_setting: { custom_voice_id: s.vendorVoice, english_normalization: true },
      audio_setting: { format: "mp3", sample_rate: 44100, bitrate: 128000, channel: 1 },
    };
  },
};

/** The copy's voice id, or null when the body has none. */
export function clonedVoiceId(body: unknown): string | null {
  const id = (body as { custom_voice_id?: unknown } | null)?.custom_voice_id;
  return typeof id === "string" && id.length > 0 ? id : null;
}
