/*
 * Kling video on fal — three generations, each read off fal's own pages.
 *
 * 4.0 (checked 2026-11-30) is the default: 3–30 s in one request, 1080p,
 * stereo audio always on. 3.0 Pro is the fallback, silent. 2.5 Turbo Pro
 * (checked 2026-09-01) stays last only so nothing breaks before 4.0 is
 * live-verified; it gets no new work. Which one a job tries first is
 * routes.ts, not this file.
 *
 * fal resells Kling ("Partner" badge); Kling's terms say nothing about
 * indemnity or training, and null is "does not say", not false.
 */
import type { ModelDescriptor, ModelOutputs } from "../io";
import type { JobKind } from "../types";
import { aspectFor, requiredStartFrame, secondsFor, type FalRequest } from "./request";

const page = (id: string) => `https://fal.ai/models/${id}`;
const TERMS = { commercialUse: true, indemnity: null, trainingOptOut: null };

/*
 * Index-aligned: the reference fitter reads resolution and aspect in pairs.
 * fal states the resolution CLASS (1080p), not pixel pairs; for image-to-video
 * the start image decides the frame and there is no aspect knob.
 */
const FRAMES_1080: Record<string, string> = { "9:16": "1080x1920", "16:9": "1920x1080", "1:1": "1080x1080", "4:3": "1440x1080", "3:4": "1080x1440" };
const outputs = (aspects: string[], duration: ModelOutputs["duration"], audio: ModelOutputs["audio"]): ModelOutputs => ({
  container: "mp4",
  resolutions: aspects.map((a) => FRAMES_1080[a]),
  aspects,
  duration,
  audio,
  count: { min: 1, max: 1 },
  delivery: "url",
  // We download the moment a job completes; a day is the abandon-the-spinner deadline.
  urlTtlSeconds: 86_400,
});

type Row = {
  key: string;
  id: string;
  label: string;
  jobs: JobKind[];
  startFrame: boolean;
  negativePrompt: boolean;
  out: ModelOutputs;
  usdPerSecond: number;
  checkedAt: string;
};

const row = (r: Row): ModelDescriptor => ({
  key: r.key,
  adapter: "fal",
  vendorModelId: r.id,
  label: r.label,
  kind: "video",
  jobs: r.jobs,
  io: {
    inputs: {
      text: true,
      // ONE image, a literal first frame the model animates — not a subject it reinterprets.
      ...(r.startFrame ? { referenceImages: { max: 1, role: "source" as const } } : {}),
      ...(r.negativePrompt ? { negativePrompt: true } : {}),
    },
    outputs: r.out,
  },
  cost: { unit: "video_seconds", amountUsd: r.usdPerSecond, verified: true, sourceUrl: page(r.id) },
  // No page claims a credential; 12.5a probes the bytes rather than believing either way.
  provenance: { c2pa: false, watermark: null },
  terms: { ...TERMS, sourceUrl: page(r.id) },
  checkedAt: r.checkedAt,
});

const K4_ASPECTS = ["9:16", "16:9", "1:1", "4:3", "3:4"];
const K4_DURATION = { min: 3, max: 30, step: 1 };
const K3_DURATION = { min: 3, max: 15, step: 1 };
const K25_DURATION = { min: 5, max: 10, allowed: [5, 10] };

export const KLING_MODELS: ModelDescriptor[] = [
  // "$0.235 [per second] at 1080p" — pinned to 1080p so the rate is exact. No
  // generate_audio field: stereo audio is always in the file.
  row({ key: "fal-kling-4-t2v", id: "kling/v4/text-to-video", label: "Kling 4.0 (text to video)", jobs: ["hero_shot", "broll"], startFrame: false, negativePrompt: false, out: outputs(K4_ASPECTS, K4_DURATION, "embedded"), usdPerSecond: 0.235, checkedAt: "2026-11-30" }),
  row({ key: "fal-kling-4-i2v", id: "kling/v4/image-to-video", label: "Kling 4.0 (image to video)", jobs: ["product_motion", "hero_shot", "broll"], startFrame: true, negativePrompt: false, out: outputs(K4_ASPECTS, K4_DURATION, "embedded"), usdPerSecond: 0.235, checkedAt: "2026-11-30" }),
  // "$0.112 (audio off)" per second. We send generate_audio: false — the
  // assembly mix supplies the sound, and fal's default (true) costs 50% more.
  row({ key: "fal-kling-3-pro-t2v", id: "fal-ai/kling-video/v3/pro/text-to-video", label: "Kling 3.0 Pro (text to video)", jobs: ["hero_shot", "broll"], startFrame: false, negativePrompt: true, out: outputs(["9:16", "16:9", "1:1"], K3_DURATION, "none"), usdPerSecond: 0.112, checkedAt: "2026-11-30" }),
  row({ key: "fal-kling-3-pro-i2v", id: "fal-ai/kling-video/v3/pro/image-to-video", label: "Kling 3.0 Pro (image to video)", jobs: ["product_motion", "hero_shot", "broll"], startFrame: true, negativePrompt: true, out: outputs(["9:16", "16:9", "1:1"], K3_DURATION, "none"), usdPerSecond: 0.112, checkedAt: "2026-11-30" }),
  // "$0.35 for a 5s video, $0.07 for every additional second" — flat $0.07/s. Silent.
  row({ key: "fal-kling-25-pro-t2v", id: "fal-ai/kling-video/v2.5-turbo/pro/text-to-video", label: "Kling 2.5 Turbo Pro (text to video)", jobs: ["hero_shot", "broll"], startFrame: false, negativePrompt: true, out: outputs(["9:16", "16:9", "1:1"], K25_DURATION, "none"), usdPerSecond: 0.07, checkedAt: "2026-09-01" }),
  row({ key: "fal-kling-25-pro-i2v", id: "fal-ai/kling-video/v2.5-turbo/pro/image-to-video", label: "Kling 2.5 Turbo Pro (image to video)", jobs: ["product_motion", "hero_shot", "broll"], startFrame: true, negativePrompt: true, out: outputs(["9:16", "16:9", "1:1"], K25_DURATION, "none"), usdPerSecond: 0.07, checkedAt: "2026-09-01" }),
];

const negative = (spec: Parameters<FalRequest>[1]) => (spec.negativePrompt ? { negative_prompt: spec.negativePrompt } : {});

/*
 * Kling 4 takes duration as an INTEGER and has no negative prompt; 3.0 and 2.5
 * take it as a STRING ("5"). Image-to-video still checks the aspect so an
 * unservable ask refuses early, though the start image decides the frame.
 */
export const KLING_REQUESTS: Record<string, FalRequest> = {
  "fal-kling-4-t2v": (m, s) => ({ prompt: s.prompt, duration: secondsFor(m, s), resolution: "1080p", aspect_ratio: aspectFor(m, s) }),
  "fal-kling-4-i2v": (m, s) => {
    aspectFor(m, s);
    return { prompt: s.prompt, start_image_url: requiredStartFrame(s), duration: secondsFor(m, s), resolution: "1080p" };
  },
  "fal-kling-3-pro-t2v": (m, s) => ({ prompt: s.prompt, duration: String(secondsFor(m, s)), aspect_ratio: aspectFor(m, s), generate_audio: false, ...negative(s) }),
  "fal-kling-3-pro-i2v": (m, s) => {
    aspectFor(m, s);
    return { prompt: s.prompt, start_image_url: requiredStartFrame(s), duration: String(secondsFor(m, s)), generate_audio: false, ...negative(s) };
  },
  "fal-kling-25-pro-t2v": (m, s) => ({ prompt: s.prompt, duration: String(secondsFor(m, s)), aspect_ratio: aspectFor(m, s), ...negative(s) }),
  "fal-kling-25-pro-i2v": (m, s) => {
    aspectFor(m, s);
    return { prompt: s.prompt, image_url: requiredStartFrame(s), duration: String(secondsFor(m, s)), ...negative(s) };
  },
};
