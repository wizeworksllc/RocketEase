/*
 * Still images on fal, each read off fal's own model page.
 *
 * FLUX 3 edit (checked 2026-11-30) is the first `product_still` route: up to
 * 10 reference images, so the real packshot conditions the picture. FLUX 3
 * and Seedream 5.5 text-to-image are scene stills. FLUX.2 [pro] (checked
 * 2026-09-01) is kept for old jobs and as the last fallback.
 *
 * All four are flat per image at the size we ask for, so the cost is
 * arithmetic, not an estimate. None takes a seed except FLUX.2.
 */
import type { ModelDescriptor, ModelOutputs } from "../io";
import type { JobKind } from "../types";
import { MediaError } from "../types";
import { aspectFor, referenceDataUris, type FalRequest } from "./request";

const page = (id: string) => `https://fal.ai/models/${id}`;

/** The size preset FLUX.2 takes for each aspect we offer. */
export const FLUX_SIZES: Record<string, string> = {
  "1:1": "square_hd",
  "4:3": "landscape_4_3",
  "3:4": "portrait_4_3",
  "16:9": "landscape_16_9",
  "9:16": "portrait_16_9",
};

const ASPECTS = ["1:1", "4:3", "3:4", "16:9", "9:16"];

/*
 * Seedream 5.5 needs 921,600–4,624,220 total pixels, so fal's named presets
 * (1024x576 for 16:9) are too small. These are ~2 MP — under the 2,610,000
 * pixel line where the price steps from $0.03 to $0.0405.
 */
export const SEEDREAM_SIZES: Record<string, { width: number; height: number }> = {
  "1:1": { width: 1440, height: 1440 },
  "4:3": { width: 1600, height: 1200 },
  "3:4": { width: 1200, height: 1600 },
  "16:9": { width: 1920, height: 1080 },
  "9:16": { width: 1080, height: 1920 },
};

/*
 * Where each reference is fitted before upload, index-aligned with ASPECTS.
 * ~1 MP to match the "1k" output we ask for; fal downscales anything bigger.
 */
const REFERENCE_FIT = ["1024x1024", "1184x888", "888x1184", "1344x756", "756x1344"];

const outputs = (resolutions: string[]): ModelOutputs => ({
  container: "png",
  resolutions,
  aspects: ASPECTS,
  audio: "none",
  count: { min: 1, max: 1 },
  delivery: "url",
  urlTtlSeconds: 86_400,
});

type Row = { key: string; id: string; label: string; jobs: JobKind[]; refs: number; seed: boolean; usd: number; checkedAt: string };

const row = (r: Row): ModelDescriptor => ({
  key: r.key,
  adapter: "fal",
  vendorModelId: r.id,
  label: r.label,
  kind: "image",
  jobs: r.jobs,
  io: {
    inputs: { text: true, ...(r.refs ? { referenceImages: { max: r.refs, role: "subject" as const } } : {}), ...(r.seed ? { seed: true } : {}) },
    outputs: outputs(r.refs ? REFERENCE_FIT : []),
  },
  cost: { unit: "images", amountUsd: r.usd, verified: true, sourceUrl: page(r.id) },
  provenance: { c2pa: false, watermark: null },
  terms: { commercialUse: true, indemnity: null, trainingOptOut: null, sourceUrl: page(r.id) },
  checkedAt: r.checkedAt,
});

export const IMAGE_MODELS: ModelDescriptor[] = [
  // "$0.048 at 1K… the number of reference images (up to 10) do not change it."
  row({ key: "fal-flux-3-edit", id: "blackforestlabs/flux-3/edit-image", label: "FLUX 3 (edit with references)", jobs: ["product_still"], refs: 10, seed: false, usd: 0.048, checkedAt: "2026-11-30" }),
  // "Each image costs $0.03 at 1K or 1.5K… $0.03 up to and including 2,610,000 pixels."
  row({ key: "fal-seedream-55", id: "bytedance/seedream/v5.5/text-to-image", label: "Seedream 5.5", jobs: ["scene_still"], refs: 0, seed: false, usd: 0.03, checkedAt: "2026-11-30" }),
  // "$0.048 at 1K" — aspect ratio does not change it.
  row({ key: "fal-flux-3", id: "blackforestlabs/flux-3/text-to-image", label: "FLUX 3", jobs: ["scene_still"], refs: 0, seed: false, usd: 0.048, checkedAt: "2026-11-30" }),
  // "$0.03 for the first megapixel"; our presets sit at ~1 MP.
  row({ key: "fal-flux-2-pro", id: "fal-ai/flux-2-pro", label: "FLUX.2 [pro] (fal)", jobs: ["scene_still"], refs: 0, seed: true, usd: 0.03, checkedAt: "2026-09-01" }),
];

/** We ask for PNG everywhere, so composites stay lossless. */
export const IMAGE_REQUESTS: Record<string, FalRequest> = {
  "fal-flux-3-edit": (m, s) => {
    const image_urls = referenceDataUris(s, m.io.inputs.referenceImages?.max ?? 0);
    if (image_urls.length === 0) throw new MediaError("A product still needs at least one reference image.", { category: "validation" });
    return { prompt: s.prompt, image_urls, resolution: "1k", aspect_ratio: aspectFor(m, s), output_format: "png" };
  },
  "fal-seedream-55": (m, s) => ({ prompt: s.prompt, image_size: SEEDREAM_SIZES[aspectFor(m, s)], num_images: 1, output_format: "png", watermark: false }),
  "fal-flux-3": (m, s) => ({ prompt: s.prompt, resolution: "1k", aspect_ratio: aspectFor(m, s), output_format: "png" }),
  "fal-flux-2-pro": (m, s) => ({
    prompt: s.prompt,
    image_size: FLUX_SIZES[aspectFor(m, s)],
    output_format: "png",
    ...(s.seed !== undefined ? { seed: s.seed } : {}),
  }),
};
