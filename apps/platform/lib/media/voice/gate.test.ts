import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({ checkVoice: vi.fn(), voiceByRemoteId: vi.fn() }));
vi.mock("./store", () => store);

import { voiceGate } from "./gate";

const ready = { id: "v1", kind: "cloned", remoteVoiceId: "mm_1", modelKey: "fal-minimax-tts" };
const say = (over = {}) => ({ workspaceId: "ws", spec: { jobKind: "voiceover" as const, prompt: "Hi", ...over } });

beforeEach(() => {
  store.checkVoice.mockReset().mockResolvedValue({ ok: true, voice: ready });
  store.voiceByRemoteId.mockReset().mockResolvedValue(ready);
});

describe("voiceGate", () => {
  it("lets a stock voice through without any record", async () => {
    expect(await voiceGate(say({ vendorVoice: "Rachel", modelKey: "fal-eleven-v4" }))).toEqual({ spec: say({ vendorVoice: "Rachel", modelKey: "fal-eleven-v4" }).spec });
    expect(store.checkVoice).not.toHaveBeenCalled();
  });

  it("refuses a copied voice id that is not this workspace's", async () => {
    store.voiceByRemoteId.mockResolvedValue(null);
    expect(await voiceGate(say({ vendorVoice: "someone_elses" }))).toEqual({ error: "That voice isn't available in this workspace." });
  });

  it("checks consent for a copied voice and pins its model and id", async () => {
    const out = await voiceGate(say({ vendorVoice: "mm_1" }));
    expect(store.checkVoice).toHaveBeenCalledWith("ws", "v1", "organic");
    expect(out).toEqual({ spec: expect.objectContaining({ voiceId: "v1", vendorVoice: "mm_1", modelKey: "fal-minimax-tts" }) });
  });

  it("passes on a consent refusal in its own words", async () => {
    store.checkVoice.mockResolvedValue({ error: "Consent was withdrawn." });
    expect(await voiceGate(say({ voiceId: "v1" }))).toEqual({ error: "Consent was withdrawn." });
  });

  it("lets only the copy job run before the copy exists", async () => {
    await voiceGate({ workspaceId: "ws", spec: { jobKind: "voice_clone", prompt: "", voiceId: "v1" } });
    expect(store.checkVoice).toHaveBeenCalledWith("ws", "v1", "organic", expect.any(Date), { making: true });
    expect(await voiceGate({ workspaceId: "ws", spec: { jobKind: "voice_clone", prompt: "" } })).toEqual({ error: expect.stringMatching(/consent/) });
  });
});
