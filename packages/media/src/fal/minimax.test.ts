import { describe, expect, it } from "vitest";
import { modelByKey } from "../catalog";
import { estimate } from "../cost";
import { isRouted, routeJob } from "../routing";
import { CLONE_SPEAKER, stockVoicesFor } from "../voices";
import type { GenerationSpec } from "../types";
import { billedQuantity, inputFor } from "./index";
import { clonedVoiceId } from "./minimax";

const model = (key: string) => modelByKey(key)!;
const speech = { assetId: "s", role: "speech" as const, bytes: new Uint8Array([1, 2, 3]), mimeType: "audio/mpeg" };
const clone: GenerationSpec = { jobKind: "voice_clone", prompt: "", references: [speech] };

describe("MiniMax voice copy", () => {
  it("sends the recording inline and asks for no paid preview", () => {
    const body = inputFor(model("fal-minimax-voice-clone"), clone);
    expect(body.audio_url).toMatch(/^data:audio\/mpeg;base64,/);
    expect(body.text).toBeNull();
  });

  it("refuses before spending when there is no recording", () => {
    expect(() => inputFor(model("fal-minimax-voice-clone"), { ...clone, references: [] })).toThrow(/recording/);
  });

  it("bills one copy at the published $1.50", () => {
    expect(billedQuantity(model("fal-minimax-voice-clone"), clone)).toEqual({ quantity: 1, unit: "renders" });
    expect(estimate(model("fal-minimax-voice-clone"), clone)).toMatchObject({ quantity: 1, amountUsd: 1.5, verified: true });
  });

  it("reads the copy's id, and nothing else counts as one", () => {
    expect(clonedVoiceId({ custom_voice_id: "v_123" })).toBe("v_123");
    expect(clonedVoiceId({ audio: { url: "x" } })).toBeNull();
    expect(clonedVoiceId(null)).toBeNull();
  });

  it("is spoken only by the model that can read its id", () => {
    expect(CLONE_SPEAKER["fal-minimax-voice-clone"]).toBe("fal-minimax-tts");
    expect(model("fal-minimax-tts").jobs).toContain("voiceover");
  });
});

describe("MiniMax speech", () => {
  const say: GenerationSpec = { jobKind: "voiceover", prompt: " Hi there ", vendorVoice: "v_123", modelKey: "fal-minimax-tts" };

  it("speaks in the copied voice, as mp3", () => {
    const body = inputFor(model("fal-minimax-tts"), say);
    expect(body.text).toBe("Hi there");
    expect(body.voice_setting).toMatchObject({ custom_voice_id: "v_123" });
    expect(body.audio_setting).toMatchObject({ format: "mp3" });
  });

  it("refuses without a copied voice, and offers no stock voices", () => {
    expect(() => inputFor(model("fal-minimax-tts"), { ...say, vendorVoice: undefined })).toThrow(/copied voice/);
    expect(stockVoicesFor("fal-minimax-tts")).toEqual([]);
  });

  it("is never picked for an ordinary voice-over", () => {
    const routed = routeJob({ jobKind: "voiceover", prompt: "Hi" }, { isConfigured: (a) => a === "fal" });
    expect(isRouted(routed) && routed.model.key).toBe("fal-eleven-v4");
  });
});
