/*
 * The mix graph as text, and the mix itself against real files.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildMixGraph } from "./mix-graph";
import { mixMusic } from "./mix";
import { MOCK_TRACKS, synthWav } from "./mock";

describe("buildMixGraph", () => {
  it("mixes music under the video's own sound, cut to the video and normalised", () => {
    const g = buildMixGraph({ videoSeconds: 12, videoHasAudio: true, musicVolume: 50, videoVolume: 100 })!;
    expect(g.filter).toContain("[1:a]aresample=48000,volume=0.5");
    expect(g.filter).toContain("afade=t=out:st=10.8:d=1.2");
    expect(g.filter).toContain("[0:a]aresample=48000,volume=1,apad[body]");
    expect(g.filter).toContain("amix=inputs=2:duration=longest:normalize=0");
    expect(g.filter).toContain("atrim=0:12,loudnorm=I=-14");
  });

  it("uses the music alone when the video is silent", () => {
    const g = buildMixGraph({ videoSeconds: 5, videoHasAudio: false, musicVolume: 35, videoVolume: 80 })!;
    expect(g.filter).not.toContain("[0:a]");
    expect(g.filter).toContain("[music]atrim=0:5");
  });

  it("refuses when everything is turned down", () => {
    expect(buildMixGraph({ videoSeconds: 5, videoHasAudio: false, musicVolume: 0, videoVolume: 80 })).toBeNull();
  });
});

const has = (bin: string) => {
  try { execFileSync(bin, ["-version"], { stdio: "ignore" }); return true; } catch { return false; }
};

describe.runIf(has("ffmpeg") && has("ffprobe"))("mixMusic", () => {
  const dir = mkdtempSync(join(tmpdir(), "rke-music-test-"));
  const probe = (bytes: Buffer) => {
    const p = join(dir, `out-${Math.random()}.mp4`);
    writeFileSync(p, bytes);
    return JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", p]).toString());
  };
  const video = (withAudio: boolean) => {
    const v = join(dir, `v-${withAudio}.mp4`);
    const audio = withAudio ? ["-f", "lavfi", "-i", "sine=frequency=200:duration=4", "-c:a", "aac"] : [];
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "color=c=blue:s=320x568:d=4", ...audio, "-c:v", "libx264", "-shortest", v]);
    return readFileSync(v);
  };

  it.each([true, false])("keeps the picture's length and delivers 48 kHz stereo (video has sound: %s)", async (withAudio) => {
    const track = MOCK_TRACKS[1];
    const out = await mixMusic({ video: video(withAudio), videoSeconds: 4, videoHasAudio: withAudio, music: synthWav(track), musicFileName: "t.wav", startMs: 5000, musicVolume: 35, videoVolume: 80 });
    expect(out.ok).toBe(true);
    const info = probe((out as { bytes: Buffer }).bytes);
    const a = info.streams.find((s: { codec_type: string }) => s.codec_type === "audio");
    expect(a.sample_rate).toBe("48000");
    expect(a.channels).toBe(2);
    expect(Math.abs(Number(info.format.duration) - 4)).toBeLessThan(0.15);
  }, 60_000);
});
