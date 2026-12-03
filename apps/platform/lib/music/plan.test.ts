import { describe, expect, it } from "vitest";
import type { MusicChoice } from "./choice";
import { planMusic, videoFormatFor, type MusicTarget } from "./plan";
import { secondsPerPhoto, slideshowSeconds } from "./slides-timing";
import { slideshowArgs } from "./slideshow";

const library: MusicChoice = { kind: "library", catalog: "mock", trackId: "t", startMs: 0, musicVolume: 35, videoVolume: 80 };
const sound: MusicChoice = { kind: "network_sound", network: "instagram", soundId: "s", title: "S", artist: null, durationMs: null, musicVolume: 35, videoVolume: 80 };
const auto: MusicChoice = { kind: "network_auto" };
const t = (over: Partial<MusicTarget>): MusicTarget => ({ network: "instagram", format: "video", formats: ["image", "carousel", "video", "reel"], hasVideo: true, photoCount: 0, ...over });

describe("planMusic", () => {
  it("mixes library music into a video everywhere", () => {
    expect(planMusic(library, t({ network: "linkedin" }))).toEqual({ kind: "mix_video" });
  });
  it("makes photos a short video where the channel takes video, and leaves them alone where it doesn't", () => {
    expect(planMusic(library, t({ hasVideo: false, photoCount: 3, format: "carousel" }))).toEqual({ kind: "mix_photos", format: "video" });
    expect(planMusic(library, t({ hasVideo: false, photoCount: 1, formats: ["image", "reel"] }))).toEqual({ kind: "mix_photos", format: "reel" });
    expect(planMusic(library, t({ network: "google_business", hasVideo: false, photoCount: 1, formats: ["text", "image"] })).kind).toBe("none");
  });
  it("attaches a network sound only on that network's Reels", () => {
    expect(planMusic(sound, t({}))).toEqual({ kind: "network_sound" });
    expect(planMusic(sound, t({ network: "facebook" })).kind).toBe("none");
    expect(planMusic(sound, t({ format: "story" })).kind).toBe("none");
    expect(planMusic(sound, t({ hasVideo: false, photoCount: 2, format: "carousel" })).kind).toBe("none");
  });
  it("asks TikTok for a song on direct photo posts only", () => {
    expect(planMusic(auto, t({ network: "tiktok", hasVideo: false, photoCount: 2 }))).toEqual({ kind: "network_auto" });
    expect(planMusic(auto, t({ network: "tiktok", hasVideo: false, photoCount: 2, draft: true })).kind).toBe("none");
    expect(planMusic(auto, t({ network: "tiktok" })).kind).toBe("none");
    expect(planMusic(auto, t({ network: "instagram", hasVideo: false, photoCount: 2 })).kind).toBe("none");
  });
  it("picks video over reel when a channel takes both", () => {
    expect(videoFormatFor(["reel", "video"])).toBe("video");
    expect(videoFormatFor(["image"])).toBeNull();
  });
});

describe("photos → video timing", () => {
  it("holds each photo for whole beats near 3 s", () => {
    expect(secondsPerPhoto(null)).toBe(3);
    expect(secondsPerPhoto(120)).toBe(3); // 6 beats of 0.5 s
    expect(secondsPerPhoto(92)).toBeCloseTo(3.261, 3); // 5 beats
    expect(slideshowSeconds(3, 120)).toBe(9);
  });
  it("fits every photo inside a 9:16 frame, then joins them", () => {
    const args = slideshowArgs(["a.jpg", "b.jpg"], 3, "out.mp4");
    const graph = args[args.indexOf("-filter_complex") + 1];
    expect(graph).toContain("force_original_aspect_ratio=decrease,pad=1080:1920");
    expect(graph).toContain("[v0][v1]concat=n=2:v=1:a=0[out]");
    expect(args.filter((a) => a === "-loop")).toHaveLength(2);
  });
});
