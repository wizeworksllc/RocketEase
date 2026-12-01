/*
 * Building a fal request body from a GenerationSpec.
 *
 * Each model family declares its own builder next to its descriptors
 * (kling.ts, images.ts); these are the checks they share. Every refusal here
 * happens BEFORE anything is sent, so a bad ask never becomes a billed job.
 */
import type { ModelDescriptor } from "../io";
import { MediaError, type GenerationSpec, type ReferenceInput } from "../types";

/** Builds the vendor body for one model. Field names are fal's, verbatim. */
export type FalRequest = (model: ModelDescriptor, spec: GenerationSpec) => Record<string, unknown>;

/**
 * References go inline as base64 data URIs: fal accepts them on any `*_url`
 * field (fal-cdn.md, 2026-09-01). The payload inflates, so anything past these
 * caps is refused with a reason instead of discovering the gateway's limit at
 * spend time.
 */
export const MAX_REFERENCE_BYTES = 4 * 1024 * 1024;
export const MAX_TOTAL_REFERENCE_BYTES = 12 * 1024 * 1024;

/** Which reference wins when a model takes fewer than we have. PRODUCT FIRST. */
const ROLE_ORDER: ReferenceInput["role"][] = ["product", "logo", "talent", "style", "source", "driving"];
const isPicture = (r: ReferenceInput) => r.role !== "speech";

/** Integer seconds the model accepts. A refusal names what it does take. */
export function secondsFor(model: ModelDescriptor, spec: GenerationSpec): number {
  const d = model.io.outputs.duration;
  if (!d) throw new MediaError(`${model.label} has no duration.`, { category: "validation" });
  const asked = spec.durationSeconds ?? d.allowed?.[0] ?? Math.max(d.min, Math.min(5, d.max));
  const fits = d.allowed ? d.allowed.includes(asked) : Number.isInteger(asked) && asked >= d.min && asked <= d.max;
  if (!fits) {
    const range = d.allowed ? d.allowed.join(" or ") : `${d.min} to ${d.max}`;
    throw new MediaError(`${model.label} renders ${range} second clips. ${asked} isn't one of them.`, { category: "validation" });
  }
  return asked;
}

export function aspectFor(model: ModelDescriptor, spec: GenerationSpec): string {
  const aspects = model.io.outputs.aspects;
  const asked = spec.aspect ?? aspects[0];
  if (!aspects.includes(asked)) {
    throw new MediaError(`${model.label} renders ${aspects.join(", ")} only.`, { category: "validation" });
  }
  return asked;
}

const dataUri = (r: ReferenceInput) => `data:${r.mimeType ?? "image/png"};base64,${Buffer.from(r.bytes!).toString("base64")}`;

/** Usable references, best first, at most `max`, each and all within the caps. */
export function referenceDataUris(spec: GenerationSpec, max: number): string[] {
  const usable = (spec.references ?? []).filter((r) => isPicture(r) && r.bytes && r.bytes.byteLength > 0);
  const best = [...usable].sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role)).slice(0, max);
  if (best.some((r) => r.bytes!.byteLength > MAX_REFERENCE_BYTES)) {
    throw new MediaError("A reference image is too large to send inline — use a smaller one.", { category: "validation" });
  }
  if (best.reduce((n, r) => n + r.bytes!.byteLength, 0) > MAX_TOTAL_REFERENCE_BYTES) {
    throw new MediaError("The reference images are too large together — use fewer or smaller ones.", { category: "validation" });
  }
  return best.map(dataUri);
}

/** The one best reference, for models that animate a single start frame. */
export const referenceDataUri = (spec: GenerationSpec): string | null => referenceDataUris(spec, 1)[0] ?? null;

/** The start frame an image-to-video model cannot run without. */
export function requiredStartFrame(spec: GenerationSpec): string {
  const image = referenceDataUri(spec);
  if (!image) throw new MediaError("Image-to-video needs a reference image, and none was provided.", { category: "validation" });
  return image;
}

/** The one reference in a role, inline, or null. Size-capped like the rest. */
export function roleDataUri(spec: GenerationSpec, role: ReferenceInput["role"]): string | null {
  const ref = (spec.references ?? []).find((r) => r.role === role && r.bytes && r.bytes.byteLength > 0);
  if (!ref) return null;
  if (ref.bytes!.byteLength > MAX_REFERENCE_BYTES) {
    throw new MediaError(`The ${role} reference is too large to send inline.`, { category: "validation" });
  }
  return dataUri(ref);
}

/** Whole seconds of speech a performance runs for. The audio sets the length. */
export function speechSeconds(model: ModelDescriptor, spec: GenerationSpec): number {
  const asked = spec.durationSeconds;
  if (!asked || asked <= 0) throw new MediaError(`${model.label} needs the length of the speech.`, { category: "validation" });
  const seconds = Math.ceil(asked);
  const d = model.io.outputs.duration;
  if (d && (seconds < d.min || seconds > d.max)) {
    throw new MediaError(`${model.label} performs ${d.min} to ${d.max} seconds of speech. This line is ${seconds}.`, { category: "validation" });
  }
  return seconds;
}
