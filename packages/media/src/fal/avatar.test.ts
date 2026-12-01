import { describe, expect, it } from "vitest";
import { modelByKey } from "../catalog";
import { estimate } from "../cost";
import { routeJob, isRouted } from "../routing";
import { isStockVoice } from "../voices";
import type { GenerationSpec, ReferenceInput } from "../types";
import { billedQuantity, inputFor } from "./index";

const portrait: ReferenceInput = { assetId: "p", role: "talent", bytes: new Uint8Array([1, 2, 3]), mimeType: "image/png" };
const speech: ReferenceInput = { assetId: "s", role: "speech", bytes: new Uint8Array([4, 5, 6]), mimeType: "audio/mpeg" };
const perform = (over: Partial<GenerationSpec> = {}): GenerationSpec => ({
  jobKind: "performance",
  prompt: "",
  aspect: "9:16",
  durationSeconds: 7.2,
  references: [portrait, speech],
  ...over,
});
const model = (key: string) => modelByKey(key)!;

describe("presenter models", () => {
  it("sends the portrait and the speech as inline data, at 1080p", () => {
    const body = inputFor(model("fal-avatar-6"), perform());
    expect(body.image_url).toMatch(/^data:image\/png;base64,/);
    expect(body.audio_url).toMatch(/^data:audio\/mpeg;base64,/);
    expect(body.resolution).toBe("1080p");
    expect(body).not.toHaveProperty("motion_prompt");
  });

  it("passes direction as HeyGen's motion prompt and OmniHuman's prompt", () => {
    expect(inputFor(model("fal-avatar-6"), perform({ prompt: "nods once" })).motion_prompt).toBe("nods once");
    expect(inputFor(model("fal-omnihuman-2"), perform({ prompt: "nods once" })).prompt).toBe("nods once");
  });

  it("refuses without a portrait or without speech, before anything is sent", () => {
    expect(() => inputFor(model("fal-avatar-6"), perform({ references: [speech] }))).toThrow(/portrait/);
    expect(() => inputFor(model("fal-avatar-6"), perform({ references: [portrait] }))).toThrow(/spoken line/);
  });

  it("bills whole seconds of speech, and the estimate agrees", () => {
    expect(billedQuantity(model("fal-avatar-6"), perform())).toEqual({ quantity: 8, unit: "video_seconds" });
    const e = estimate(model("fal-avatar-6"), perform({ durationSeconds: 8 }));
    expect("amountUsd" in e && e.amountUsd).toBeCloseTo(0.8);
  });

  it("refuses a line OmniHuman cannot perform, naming its range", () => {
    expect(() => billedQuantity(model("fal-omnihuman-2"), perform({ durationSeconds: 2 }))).toThrow(/4 to 300/);
    expect(() => billedQuantity(model("fal-avatar-6"), perform({ durationSeconds: undefined }))).toThrow(/length of the speech/);
  });

  it("is never routed a speech track it cannot take", () => {
    const r = routeJob({ jobKind: "hero_shot", prompt: "x", references: [speech] }, { isConfigured: () => true });
    expect(isRouted(r)).toBe(false);
    expect(r.rejected.some((x) => /speech audio/.test(x.why))).toBe(true);
  });

  it("routes a performance to HeyGen first when fal is configured", () => {
    const r = routeJob(perform({ durationSeconds: 7 }), { isConfigured: (a) => a === "fal" });
    expect(isRouted(r) && r.model.key).toBe("fal-avatar-6");
  });
});

describe("ElevenLabs v4", () => {
  const m = () => model("fal-eleven-v4");
  const say = (over: Partial<GenerationSpec> = {}): GenerationSpec => ({ jobKind: "voiceover", prompt: " Hello there. ", ...over });

  it("reads the trimmed script in the chosen stock voice", () => {
    expect(inputFor(m(), say({ vendorVoice: "Aria" }))).toMatchObject({ text: "Hello there.", voice: "Aria", output_format: "mp3_44100_128" });
    expect(inputFor(m(), say()).voice).toBe("Rachel");
  });

  it("refuses a voice it does not have, and a script past 5,000 characters", () => {
    expect(() => inputFor(m(), say({ vendorVoice: "alloy" }))).toThrow(/No such voice/);
    expect(() => inputFor(m(), say({ prompt: "a".repeat(5001) }))).toThrow(/5000 characters/);
  });

  it("bills per character at the published rate", () => {
    expect(billedQuantity(m(), say())).toEqual({ quantity: 12, unit: "characters" });
    expect(isStockVoice("fal-eleven-v4", "Aria")).toBe(true);
    expect(isStockVoice("fal-eleven-v4", "alloy")).toBe(false);
  });
});
