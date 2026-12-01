/*
 * Talking presenters on fal: a portrait plus a speech track in, a lip-synced
 * clip out. The `performance` job, and the heart of UGC-style video.
 *
 * Read off each model page on 2026-11-30. HeyGen sells Avatar 6 THROUGH fal
 * as a partner API; it does not run on fal's GPUs, but it bills and queues the
 * same way. The audio sets the length, so the bill is per second of speech.
 */
import type { ModelDescriptor } from "../io";
import { MediaError } from "../types";
import { aspectFor, roleDataUri, type FalRequest } from "./request";

const page = (id: string) => `https://fal.ai/models/${id}`;
const CHECKED_AT = "2026-11-30";

/* The portrait is fitted to the placement before upload; the clip keeps its frame. */
const ASPECTS = ["9:16", "16:9", "1:1"];
const FRAMES = ["1080x1920", "1920x1080", "1080x1080"];

type Row = { key: string; id: string; label: string; usd: number; seconds: { min: number; max: number } };

const row = (r: Row): ModelDescriptor => ({
  key: r.key,
  adapter: "fal",
  vendorModelId: r.id,
  label: r.label,
  kind: "video",
  jobs: ["performance"],
  io: {
    inputs: { text: true, referenceImages: { max: 1, role: "subject" }, referenceAudio: { max: 1 } },
    outputs: {
      container: "mp4",
      resolutions: FRAMES,
      aspects: ASPECTS,
      duration: r.seconds,
      audio: "embedded",
      count: { min: 1, max: 1 },
      delivery: "url",
      urlTtlSeconds: 86_400,
    },
  },
  cost: { unit: "video_seconds", amountUsd: r.usd, verified: true, sourceUrl: page(r.id) },
  provenance: { c2pa: false, watermark: null },
  terms: { commercialUse: true, indemnity: null, trainingOptOut: null, sourceUrl: page(r.id) },
  checkedAt: CHECKED_AT,
});

/*
 * HeyGen publishes no maximum line length on fal. 60 seconds is RocketEase's
 * own cap: one line of a short ad, and a bounded spend if a script runs long.
 */
const OUR_LINE_CAP = { min: 1, max: 60 };

export const AVATAR_MODELS: ModelDescriptor[] = [
  // "$0.10 per second for 1080p… Video length follows the input speech audio."
  row({ key: "fal-avatar-6", id: "heygen/avatar-6/image-to-video", label: "HeyGen Avatar 6", usd: 0.1, seconds: OUR_LINE_CAP }),
  // "$0.05 per second for 1080p."
  row({ key: "fal-avatar-6-turbo", id: "heygen/avatar-6/turbo/image-to-video", label: "HeyGen Avatar 6 Turbo", usd: 0.05, seconds: OUR_LINE_CAP }),
  // "$0.105 per second"; audio "between 4 and 300 seconds" — published.
  row({ key: "fal-omnihuman-2", id: "bytedance/omnihuman/v2", label: "OmniHuman 2", usd: 0.105, seconds: { min: 4, max: 300 } }),
];

/** Both inputs, or a refusal before anything is sent. */
function portraitAndSpeech(spec: Parameters<FalRequest>[1]) {
  const image_url = roleDataUri(spec, "talent");
  if (!image_url) throw new MediaError("A presenter clip needs the presenter's portrait.", { category: "validation" });
  const audio_url = roleDataUri(spec, "speech");
  if (!audio_url) throw new MediaError("A presenter clip needs the spoken line as audio.", { category: "validation" });
  return { image_url, audio_url };
}

const direction = (prompt: string) => (prompt.trim() ? prompt.trim() : null);

const heygen: FalRequest = (m, s) => {
  aspectFor(m, s);
  const motion = direction(s.prompt);
  return { ...portraitAndSpeech(s), resolution: "1080p", ...(motion ? { motion_prompt: motion } : {}) };
};

export const AVATAR_REQUESTS: Record<string, FalRequest> = {
  "fal-avatar-6": heygen,
  "fal-avatar-6-turbo": heygen,
  "fal-omnihuman-2": (m, s) => {
    aspectFor(m, s);
    const motion = direction(s.prompt);
    return { ...portraitAndSpeech(s), ...(motion ? { prompt: motion } : {}) };
  },
};
