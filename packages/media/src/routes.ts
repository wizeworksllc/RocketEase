/*
 * Which models serve each job kind, in the order routing tries them.
 *
 * This table IS the provider choice. Moving a job to another vendor is an edit
 * to one line here, and nothing else changes: the descriptor says what a model
 * can do, this says when we want it. Order is per JOB, so making Seedance the
 * hero-shot default no longer reorders every other job the way the old
 * catalog-array order did.
 *
 * Mocks lead every row: they are only configured with MEDIA_ENABLE_MOCK=1, so a
 * dev box spends nothing, and production skips them as unconfigured.
 *
 * A retired model may stay listed — routing drops it on its `retiredAt` — but a
 * model with a known end date must not be the ONLY live entry for a job.
 */
import type { JobKind } from "./types";

export const ROUTES: Record<JobKind, readonly string[]> = {
  // The packshot conditions the picture; nothing else here takes references.
  product_still: ["mock-image", "fal-flux-3-edit"],
  // Azure stays first while it is the live, measured image path.
  scene_still: ["mock-image", "azure-gpt-image-2", "fal-seedream-55", "fal-flux-3", "fal-flux-2-pro", "gpt-image-2"],
  typographic_still: ["mock-image"],
  // Kling 4.0 first; 3.0 Pro is the silent, cheaper fallback; 2.5 only until 4.0 is live-verified.
  product_motion: ["mock-video", "fal-kling-4-i2v", "fal-kling-3-pro-i2v", "fal-kling-25-pro-i2v"],
  hero_shot: ["mock-video", "fal-kling-4-t2v", "fal-kling-4-i2v", "fal-kling-3-pro-t2v", "fal-kling-3-pro-i2v", "fal-kling-25-pro-t2v", "fal-kling-25-pro-i2v"],
  sequence: ["mock-video"],
  // Nobody inspects b-roll: the cheaper silent model leads.
  broll: ["mock-video", "fal-kling-3-pro-t2v", "fal-kling-3-pro-i2v", "fal-kling-4-t2v", "fal-kling-4-i2v", "fal-kling-25-pro-t2v", "fal-kling-25-pro-i2v"],
  footage_edit: [],
  performance: ["mock-performance", "fal-avatar-6", "fal-avatar-6-turbo", "fal-omnihuman-2"],
  // fal-minimax-tts speaks only a copied voice, so it is reached by its pinned key.
  voiceover: ["mock-audio", "fal-eleven-v4", "azure-gpt-4o-mini-tts", "fal-minimax-tts"],
  music: ["mock-audio"],
  sfx: ["mock-audio"],
  transcribe: [],
  dub: [],
  voice_clone: ["mock-voice-clone", "fal-minimax-voice-clone"],
};
