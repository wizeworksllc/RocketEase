/*
 * The stock voices each voice-over model reads in, by model key.
 *
 * A voice name only means something to ONE model: "Aria" is ElevenLabs,
 * "alloy" is OpenAI. So a person picks a model and a voice together, and the
 * request pins that model. Stock voices need no consent record.
 */
import { ELEVEN_VOICES } from "./fal/voice";
import { SPEECH_VOICES } from "./speech/models";

export const STOCK_VOICES: Record<string, readonly string[]> = {
  "mock-audio": ["Test voice"],
  "fal-eleven-v4": ELEVEN_VOICES,
  "azure-gpt-4o-mini-tts": SPEECH_VOICES,
};

export const stockVoicesFor = (modelKey: string): readonly string[] => STOCK_VOICES[modelKey] ?? [];

export const isStockVoice = (modelKey: string, voice: string) => stockVoicesFor(modelKey).includes(voice);

/** The model that speaks a voice each copy model makes. A copy is useless to any other. */
export const CLONE_SPEAKER: Record<string, string> = {
  "mock-voice-clone": "mock-audio",
  "fal-minimax-voice-clone": "fal-minimax-tts",
};

export { MIN_CLONE_SAMPLE_SECONDS } from "./fal/minimax";
