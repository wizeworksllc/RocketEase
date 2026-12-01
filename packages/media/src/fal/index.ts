/*
 * The fal.ai adapter — the breadth adapter (docs/media-generation.md §4):
 * one queue contract in front of many models, so adding a fal-hosted model is
 * a registry row in ./models.ts, never new plumbing.
 *
 * NOT synchronous: a Kling clip renders for minutes, so `start` submits and
 * the worker polls. fal returns per-request status/response URLs and its docs
 * say to use them rather than construct them — they ride in `handle.meta`,
 * which the platform persists (media_job.remote_meta) so a poll in another
 * process still has them. `meta` also carries the billed quantity, because
 * fal's response does not echo it and an unbilled success is the exact bug
 * docs/bugs/B-004 exists to prevent.
 *
 * fal exposes no idempotency key, so `reconcile` answers from THIS process,
 * the same way sora/ and openai/ do: null means "never attempted here, safe
 * to start"; attempted-but-lost throws rather than silently re-spending.
 */
import type { MediaAdapter } from "../adapter";
import { estimate } from "../cost";
import type { ModelDescriptor } from "../io";
import { MediaError, type CostUnit, type GenerationSpec, type MediaJobHandle, type MediaJobState, type RawOutput } from "../types";
import { FAL_MODELS, FAL_REQUESTS } from "./models";
import { secondsFor } from "./request";
import { download, readResponse, readStatus, submit, type FalConfig } from "./transport";

/** Keys we sent to the vendor. Outlives the bytes, because spend outlives them. */
const attempted = new Set<string>();

export { FLUX_SIZES, SEEDREAM_SIZES } from "./images";
export { MAX_REFERENCE_BYTES, MAX_TOTAL_REFERENCE_BYTES, aspectFor, referenceDataUri, referenceDataUris, secondsFor } from "./request";

const config = (): FalConfig | null => {
  const key = process.env.FAL_KEY;
  return key ? { key } : null;
};

const need = (c: FalConfig | null): FalConfig => {
  if (!c) throw new MediaError("fal generation is not configured.", { category: "unconfigured" });
  return c;
};

const modelFor = (key: string): ModelDescriptor | null => FAL_MODELS.find((m) => m.key === key) ?? null;

/** The vendor body for a row. Each family declares its own builder (models.ts). */
export function inputFor(model: ModelDescriptor, spec: GenerationSpec): Record<string, unknown> {
  const build = FAL_REQUESTS[model.key];
  if (!build) throw new MediaError(`No fal request shape is defined for ${model.key}.`, { category: "validation" });
  return build(model, spec);
}

/** What this job bills, carried in meta because fal never echoes it back. */
function billedQuantity(model: ModelDescriptor, spec: GenerationSpec): { quantity: number; unit: CostUnit } {
  if (model.kind === "video") return { quantity: secondsFor(model, spec), unit: "video_seconds" };
  return { quantity: spec.count ?? 1, unit: "images" };
}

/** The documented URL shapes — the FALLBACK for rows without persisted meta. */
const constructedUrls = (model: ModelDescriptor, requestId: string) => ({
  statusUrl: `https://queue.fal.run/${model.vendorModelId}/requests/${requestId}/status`,
  responseUrl: `https://queue.fal.run/${model.vendorModelId}/requests/${requestId}`,
});

/** Every output URL the payload names, in the shapes fal's models use. */
export function urlsFrom(body: unknown): string[] {
  if (!body || typeof body !== "object") return [];
  const b = body as { video?: { url?: string }; images?: Array<{ url?: string }>; audio?: { url?: string } };
  const urls = [b.video?.url, b.audio?.url, ...(b.images ?? []).map((i) => i?.url)];
  return urls.filter((u): u is string => typeof u === "string" && u.length > 0);
}

function succeededState(handle: MediaJobHandle, model: ModelDescriptor, body: unknown): MediaJobState {
  const outputUrls = urlsFrom(body);
  if (outputUrls.length === 0) {
    return { handle, status: "failed", error: new MediaError("The model completed but returned no output.", { category: "unknown" }) };
  }
  const quantity = typeof handle.meta?.quantity === "number" ? handle.meta.quantity : model.kind === "image" ? 1 : null;
  const unit = (handle.meta?.unit as CostUnit | undefined) ?? (model.kind === "image" ? "images" : "video_seconds");
  return {
    handle,
    status: "succeeded",
    outputUrls,
    // The rate is published and verified on the model page, so the cost is
    // arithmetic, not an estimate — and reporting it here is what keeps the
    // spend ceiling armed without a config step (docs/bugs/B-009).
    usage:
      quantity !== null
        ? { quantity, unit, costUsd: model.cost.verified && model.cost.amountUsd !== null ? Math.round(quantity * model.cost.amountUsd * 1e6) / 1e6 : undefined }
        : undefined,
  };
}

export function falAdapter(): MediaAdapter {
  return {
    key: "fal",
    // Deliberately absent `synchronous`: everything goes through the queue.
    models: () => FAL_MODELS,
    configured: () => config() !== null,
    estimate: (model, spec) => estimate(model, spec),

    async start(model, spec, idempotencyKey) {
      const c = need(config());
      const input = inputFor(model, spec); // validation throws BEFORE attempted.add — nothing was sent
      const billed = billedQuantity(model, spec);

      // Recorded BEFORE the call: if submit throws ambiguously, reconcile must know we tried.
      attempted.add(idempotencyKey);
      const queued = await submit(c, model.vendorModelId, input);
      if (!queued.request_id) throw new MediaError("fal accepted the job but returned no request id.", { category: "unknown", ambiguous: true });

      const urls = { statusUrl: queued.status_url, responseUrl: queued.response_url };
      return {
        adapter: "fal",
        modelKey: model.key,
        remoteJobId: queued.request_id,
        idempotencyKey,
        meta: { ...urls, quantity: billed.quantity, unit: billed.unit },
      };
    },

    async poll(handle) {
      const c = need(config());
      const model = modelFor(handle.modelKey);
      if (!model) throw new MediaError(`Unknown fal model ${handle.modelKey}.`, { category: "validation" });
      const fallback = constructedUrls(model, handle.remoteJobId);
      const statusUrl = typeof handle.meta?.statusUrl === "string" ? handle.meta.statusUrl : fallback.statusUrl;
      const responseUrl = typeof handle.meta?.responseUrl === "string" ? handle.meta.responseUrl : fallback.responseUrl;

      const status = (await readStatus(c, statusUrl)).status ?? "";
      if (status === "IN_QUEUE") return { handle, status: "queued" };
      if (status !== "COMPLETED") return { handle, status: "running" }; // unknown statuses stay running, never finished

      try {
        return succeededState(handle, model, await readResponse(c, responseUrl));
      } catch (err) {
        // A non-retryable refusal from the response endpoint IS the verdict on
        // a completed request; a transient one is rethrown for the next sweep.
        if (err instanceof MediaError && !err.retryable && !err.ambiguous) return { handle, status: "failed", error: err };
        throw err;
      }
    },

    async fetch(state) {
      const model = modelFor(state.handle.modelKey);
      const mime = model?.kind === "video" ? "video/mp4" : "image/png";
      const urls = state.outputUrls ?? [];
      if (urls.length === 0) throw new MediaError("The fal job succeeded but named no output.", { category: "unknown" });
      const outputs: RawOutput[] = [];
      for (const url of urls) outputs.push({ bytes: await download(url), claimedMimeType: mime });
      return outputs;
    },

    async reconcile(idempotencyKey) {
      if (!attempted.has(idempotencyKey)) return null;
      throw new MediaError(
        "A fal job was started for this request and its result was lost. fal exposes no idempotency lookup, so resolve it by hand before retrying.",
        { category: "unknown", ambiguous: true },
      );
    },
  };
}

export { FAL_MODELS } from "./models";
/** Tests only: forget what this process attempted. */
export const __resetFalJobs = () => attempted.clear();
