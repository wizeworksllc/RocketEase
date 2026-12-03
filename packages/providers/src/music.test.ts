import { describe, expect, it } from "vitest";
import { audioParams, toSound } from "./meta/audio";
import { autoMusicOn, networkVolume, soundsOn } from "./music";
import { photoBody } from "./tiktok/publish";
import type { PublishRequest } from "./types";

const req = (extra: Partial<PublishRequest> = {}): PublishRequest => ({ idempotencyKey: "k", format: "carousel", text: "Hello", media: [{ url: "https://x/a.jpg", mimeType: "image/jpeg" }], ...extra });

describe("network music", () => {
  it("says which networks add music themselves", () => {
    expect(soundsOn("instagram", "reel")).toBe(true);
    expect(soundsOn("instagram", "carousel")).toBe(false);
    expect(soundsOn("facebook", "video")).toBe(false);
    expect(autoMusicOn("tiktok")).toBe(true);
    expect(autoMusicOn("linkedin")).toBe(false);
  });

  it("maps our 0–100 onto a network's 1–100", () => {
    expect(networkVolume(0)).toBe(1);
    expect(networkVolume(35.4)).toBe(35);
    expect(networkVolume(140)).toBe(100);
  });

  it("builds audio_configuration only for a chosen sound", () => {
    expect(audioParams(req())).toEqual({});
    expect(audioParams(req({ networkMusic: { kind: "auto" } }))).toEqual({});
    const p = audioParams(req({ networkMusic: { kind: "sound", soundId: "123", musicVolume: 0, videoVolume: 80 } }));
    expect(JSON.parse(p.audio_configuration)).toEqual({ audio_id: "123", audio_volume: 1, video_volume: 80 });
  });

  it("reads both spellings of Instagram's cover field", () => {
    expect(toSound({ audio_id: "1", title: "A", cover_artwork_thumbnail_uri: "u", duration_in_ms: 3000 })).toMatchObject({ id: "1", coverUrl: "u", durationMs: 3000 });
    expect(toSound({ id: "2", cover_artwork_thumbnail_url: "v" })).toMatchObject({ id: "2", title: "Untitled sound", coverUrl: "v" });
    expect(toSound({})).toBeNull();
  });

  it("asks TikTok for a song on a direct photo post only when chosen", () => {
    expect(photoBody(req(), "SELF_ONLY", {}).post_info).not.toHaveProperty("auto_add_music");
    expect(photoBody(req({ networkMusic: { kind: "auto" } }), "SELF_ONLY", {}).post_info).toMatchObject({ auto_add_music: true });
  });
});
