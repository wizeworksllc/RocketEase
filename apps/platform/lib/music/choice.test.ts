import { describe, expect, it } from "vitest";
import { DEFAULT_MUSIC_VOLUME, DEFAULT_VIDEO_VOLUME, formatClock, maxStartMs, readLibraryMusic, readMusicChoice, volumeDb, withMusic } from "./choice";
import { mixFingerprint, sourceKey } from "./fingerprint";

const base = { kind: "library", catalog: "epidemic", trackId: "t1", startMs: 1200, musicVolume: 40, videoVolume: 70 };

describe("readMusicChoice", () => {
  it("reads a stored choice", () => {
    expect(readMusicChoice({ music: base })).toEqual(base);
  });

  it("is null for anything it can't read", () => {
    expect(readMusicChoice({})).toBeNull();
    expect(readMusicChoice(null)).toBeNull();
    expect(readMusicChoice({ music: "x" })).toBeNull();
    expect(readMusicChoice({ music: { ...base, kind: "instagram" } })).toBeNull();
    expect(readMusicChoice({ music: { ...base, trackId: "" } })).toBeNull();
  });

  it("clamps volumes and fills defaults rather than trusting the draft", () => {
    const c = readMusicChoice({ music: { ...base, musicVolume: 400, videoVolume: undefined, startMs: -5 } });
    expect(c).toMatchObject({ musicVolume: 100, videoVolume: DEFAULT_VIDEO_VOLUME, startMs: 0 });
    expect(readLibraryMusic({ music: { ...base, musicVolume: "loud" } })?.musicVolume).toBe(DEFAULT_MUSIC_VOLUME);
  });
});

describe("network music", () => {
  it("reads a network sound and keeps only what Create shows", () => {
    const c = readMusicChoice({ music: { kind: "network_sound", network: "instagram", soundId: "123", title: "  Song ", musicVolume: 60 } });
    expect(c).toEqual({ kind: "network_sound", network: "instagram", soundId: "123", title: "Song", artist: null, durationMs: null, musicVolume: 60, videoVolume: DEFAULT_VIDEO_VOLUME });
    expect(readMusicChoice({ music: { kind: "network_sound", network: "instagram" } })).toBeNull();
  });
  it("reads the network-picks choice, and the mixer never sees either", () => {
    expect(readMusicChoice({ music: { kind: "network_auto" } })).toEqual({ kind: "network_auto" });
    expect(readLibraryMusic({ music: { kind: "network_auto" } })).toBeNull();
  });
});

describe("withMusic", () => {
  it("sets and removes music, keeping every other setting", () => {
    const c = readMusicChoice({ music: base })!;
    expect(withMusic({ privacy: "PUBLIC" }, c)).toEqual({ privacy: "PUBLIC", music: c });
    expect(withMusic({ privacy: "PUBLIC", music: c }, null)).toEqual({ privacy: "PUBLIC" });
  });
});

describe("volumeDb", () => {
  it("is unity at 100 and leaves the input out at 0", () => {
    expect(volumeDb(100)).toBe(0);
    expect(volumeDb(50)).toBe(-6.02);
    expect(volumeDb(0)).toBeNull();
  });
});

describe("maxStartMs", () => {
  it("is the latest start that still fills the video", () => {
    expect(maxStartMs(60, 15)).toBe(45_000);
  });
  it("is 0 when the song is shorter than the video", () => {
    expect(maxStartMs(10, 15)).toBe(0);
  });
});

describe("mixFingerprint", () => {
  it("changes with anything that changes the file, and nothing else", () => {
    const c = readLibraryMusic({ music: base })!;
    expect(mixFingerprint({ videoAssetId: "v1" }, c)).toBe(mixFingerprint("v1", c));
    expect(mixFingerprint({ photoAssetIds: ["a", "b"] }, c)).not.toBe(mixFingerprint({ photoAssetIds: ["b", "a"] }, c));
    expect(sourceKey({ photoAssetIds: ["a", "b"] })).toBe("photos:a,b");
    expect(mixFingerprint("v1", c)).toBe(mixFingerprint("v1", { ...c }));
    expect(mixFingerprint("v1", c)).not.toBe(mixFingerprint("v2", c));
    expect(mixFingerprint("v1", c)).not.toBe(mixFingerprint("v1", { ...c, startMs: 1300 }));
    expect(mixFingerprint("v1", c)).not.toBe(mixFingerprint("v1", { ...c, musicVolume: 41 }));
  });
});

it("formats a clock", () => {
  expect(formatClock(65_400)).toBe("1:05");
});
