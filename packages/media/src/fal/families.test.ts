/*
 * The request shapes added 2026-11-30, pinned to the field names on fal's own
 * schemas, plus the rules every family must keep.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { modelByKey } from "../catalog";
import type { GenerationSpec } from "../types";
import { falAdapter, inputFor, SEEDREAM_SIZES, __resetFalJobs } from "./index";
import { FAL_MODELS, FAL_REQUESTS } from "./models";

const m = (key: string) => modelByKey(key)!;
const spec = (over: Partial<GenerationSpec> = {}): GenerationSpec => ({ jobKind: "hero_shot", prompt: "a lemon rotating", ...over });
const ref = (role: "product" | "style", n = 1) => ({ assetId: `${role}${n}`, role, bytes: new Uint8Array([n]), mimeType: "image/png" });

beforeEach(() => {
  __resetFalJobs();
  vi.stubEnv("FAL_KEY", "test-key");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("every fal row", () => {
  it("has a request builder — a descriptor nobody can call is a dead row", () => {
    for (const model of FAL_MODELS) expect(FAL_REQUESTS[model.key], model.key).toBeTypeOf("function");
  });

  it("asks fal not to swap in an 'equivalent' model, so the one we priced is the one that runs", async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ request_id: "r1" }) }));
    vi.stubGlobal("fetch", fetchMock);
    await falAdapter().start(m("fal-kling-4-t2v"), spec(), "media_1");
    const init = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect((init.headers as Record<string, string>)["x-app-fal-disable-fallback"]).toBe("true");
  });
});

describe("Kling 4.0", () => {
  it("sends duration as an integer at 1080p, with no negative prompt field", () => {
    expect(inputFor(m("fal-kling-4-t2v"), spec({ durationSeconds: 12, aspect: "9:16", negativePrompt: "blur" }))).toEqual({
      prompt: "a lemon rotating",
      duration: 12,
      resolution: "1080p",
      aspect_ratio: "9:16",
    });
  });

  it("defaults to 5 seconds rather than the most expensive length", () => {
    expect(inputFor(m("fal-kling-4-t2v"), spec())).toMatchObject({ duration: 5 });
  });

  it("refuses outside 3–30 seconds before anything is sent", () => {
    expect(() => inputFor(m("fal-kling-4-t2v"), spec({ durationSeconds: 31 }))).toThrow(/3 to 30/);
    expect(() => inputFor(m("fal-kling-4-t2v"), spec({ durationSeconds: 2 }))).toThrow(/3 to 30/);
  });

  it("image-to-video sends the packshot as start_image_url and refuses without one", () => {
    expect(() => inputFor(m("fal-kling-4-i2v"), spec())).toThrow(/reference image/);
    const input = inputFor(m("fal-kling-4-i2v"), spec({ references: [ref("style"), ref("product")] }));
    expect(input.start_image_url).toBe(`data:image/png;base64,${Buffer.from([1]).toString("base64")}`);
    expect(input).not.toHaveProperty("aspect_ratio");
  });

  it("bills at the 1080p rate it is pinned to", () => {
    expect(m("fal-kling-4-t2v").cost).toMatchObject({ amountUsd: 0.235, verified: true, unit: "video_seconds" });
  });
});

describe("Kling 3.0 Pro", () => {
  it("turns audio OFF — fal's default is on and costs half as much again", () => {
    expect(inputFor(m("fal-kling-3-pro-t2v"), spec({ durationSeconds: 15 }))).toMatchObject({ duration: "15", generate_audio: false });
  });
});

describe("images", () => {
  it("FLUX 3 edit sends product references first, at most ten", () => {
    const refs = [ref("style", 1), ...Array.from({ length: 11 }, (_, i) => ref("product", i + 2))];
    const input = inputFor(m("fal-flux-3-edit"), spec({ jobKind: "product_still", aspect: "4:3", references: refs }));
    const urls = input.image_urls as string[];
    expect(urls).toHaveLength(10);
    expect(urls).not.toContain(`data:image/png;base64,${Buffer.from([1]).toString("base64")}`);
    expect(input).toMatchObject({ resolution: "1k", aspect_ratio: "4:3", output_format: "png" });
  });

  it("FLUX 3 edit refuses a product still with no reference", () => {
    expect(() => inputFor(m("fal-flux-3-edit"), spec({ jobKind: "product_still" }))).toThrow(/at least one reference/);
  });

  it("Seedream sizes sit inside its pixel range and under the price step", () => {
    for (const { width, height } of Object.values(SEEDREAM_SIZES)) {
      expect(width * height).toBeGreaterThanOrEqual(921_600);
      expect(width * height).toBeLessThanOrEqual(2_610_000);
    }
    expect(inputFor(m("fal-seedream-55"), spec({ jobKind: "scene_still", aspect: "9:16" }))).toEqual({
      prompt: "a lemon rotating",
      image_size: { width: 1080, height: 1920 },
      num_images: 1,
      output_format: "png",
      watermark: false,
    });
  });
});
