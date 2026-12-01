/*
 * ElevenLabs Eleven v4 on fal: voice-over that sounds like a person.
 *
 * Read off the model page on 2026-11-30: $0.08 per 1,000 characters, up to
 * 5,000 characters a request. The voices below are the ones the page lists by
 * name. Each is a stock voice, so it needs no consent record.
 */
import type { ModelDescriptor } from "../io";
import { MediaError } from "../types";
import type { FalRequest } from "./request";

const ID = "elevenlabs/tts/eleven-v4";
const PAGE = `https://fal.ai/models/${ID}`;
const MAX_CHARACTERS = 5000;

/** fal's documented default first, then its listed examples. */
export const ELEVEN_VOICES = [
  "Rachel", "Aria", "Roger", "Sarah", "Laura", "Charlie", "George", "Callum", "River", "Liam",
  "Charlotte", "Alice", "Matilda", "Will", "Jessica", "Eric", "Chris", "Brian", "Daniel", "Lily", "Bill",
] as const;

export const VOICE_MODELS: ModelDescriptor[] = [
  {
    key: "fal-eleven-v4",
    adapter: "fal",
    vendorModelId: ID,
    label: "ElevenLabs v4",
    kind: "audio",
    jobs: ["voiceover"],
    io: {
      inputs: { text: true },
      // No duration is published: the length is whatever the script takes.
      outputs: { container: "mp3", resolutions: [], aspects: [], audio: "separate", count: { min: 1, max: 1 }, delivery: "url", urlTtlSeconds: 86_400 },
    },
    cost: { unit: "characters", amountUsd: 0.00008, verified: true, sourceUrl: PAGE },
    provenance: { c2pa: false, watermark: null },
    terms: { commercialUse: true, indemnity: null, trainingOptOut: null, sourceUrl: PAGE },
    checkedAt: "2026-11-30",
  },
];

export const VOICE_REQUESTS: Record<string, FalRequest> = {
  "fal-eleven-v4": (m, s) => {
    const text = s.prompt.trim();
    if (!text) throw new MediaError("There is no script to read.", { category: "validation" });
    if (text.length > MAX_CHARACTERS) {
      throw new MediaError(`${m.label} reads up to ${MAX_CHARACTERS} characters at a time. This script is ${text.length}.`, { category: "validation" });
    }
    const voice = s.vendorVoice ?? ELEVEN_VOICES[0];
    if (!(ELEVEN_VOICES as readonly string[]).includes(voice)) {
      throw new MediaError(`No such voice "${voice}". ${m.label} reads in ${ELEVEN_VOICES.join(", ")}.`, { category: "validation" });
    }
    return { text, voice, output_format: "mp3_44100_128", ...(s.language ? { language_code: s.language.slice(0, 2) } : {}) };
  },
};
