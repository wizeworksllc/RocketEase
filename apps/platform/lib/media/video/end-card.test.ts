/*
 * The end card through real ffmpeg: the cut must get LONGER by the fade and
 * the hold, the last frame must be the card, and the sound must still be there.
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { ffmpegPath, run, toolsAvailable } from "@/lib/media/ffmpeg";
import { probeBuffer } from "@/lib/media/probe";
import { withScratch } from "@/lib/media/scratch";
import { assembleVideo } from "./assemble";
import { endCardGraph } from "./end-card";
import { ASSEMBLY_FPS, TARGET_LUFS, type AssemblySpec } from "./spec";

const tools = await toolsAvailable();
const W = 180;
const H = 320;

const blueClip = () =>
  withScratch("clip", async (dir) => {
    await run(ffmpegPath(), ["-hide_banner", "-nostdin", "-y", "-f", "lavfi", "-i", `color=c=blue:s=${W}x${H}:d=2:r=30`, "-f", "lavfi", "-i", "sine=frequency=440:duration=2", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", "c.mp4"], { cwd: dir, timeoutMs: 60_000 });
    return { bytes: await readFile(join(dir, "c.mp4")), extension: ".mp4" };
  });

const spec: AssemblySpec = {
  canvas: { width: W, height: H },
  fps: ASSEMBLY_FPS,
  shots: [{ shotId: "s0", assetId: "b", trimStartMs: 0, durationMs: 1500, offsetMs: 0 }],
  totalMs: 1500,
  audio: { duckDb: 12, musicGainDb: -18 },
  targetLufs: TARGET_LUFS,
};

async function rgbAt(video: Buffer, seconds: string): Promise<number[]> {
  return withScratch("frame", async (dir) => {
    await writeFile(join(dir, "v.mp4"), video);
    await run(ffmpegPath(), ["-hide_banner", "-nostdin", "-y", "-ss", seconds, "-i", "v.mp4", "-frames:v", "1", "f.png"], { cwd: dir, timeoutMs: 60_000 });
    return (await sharp(await readFile(join(dir, "f.png"))).stats()).channels.slice(0, 3).map((c) => c.mean);
  });
}

describe("endCardGraph", () => {
  it("holds the last frame, fades the card in where the cut ends, and runs fade + hold longer", () => {
    const g = endCardGraph("vout", 2, 12_400, { png: Buffer.alloc(0), fadeMs: 400, holdMs: 2500 });
    expect(g.totalMs).toBe(15_300);
    expect(g.chains[0]).toBe("[vout]tpad=stop_mode=clone:stop_duration=3.900[ecbody]");
    expect(g.chains[1]).toContain("fade=t=in:st=12.400:d=0.400:alpha=1");
    expect(g.videoLabel).toBe("ecout");
  });
});

describe.skipIf(!tools.ffmpeg)("assembleVideo with an end card", () => {
  it("adds the card after the last shot, keeps the sound, and ends on the card", async () => {
    const png = await sharp({ create: { width: W, height: H, channels: 4, background: "#ffffff" } }).png().toBuffer();
    const result = await assembleVideo({ spec, clips: { b: await blueClip() }, endCard: { png, fadeMs: 400, holdMs: 1000 } });
    if (!result.ok) throw new Error(result.reason);

    const { probe } = await probeBuffer(result.bytes, "out.mp4");
    expect(probe.durationSeconds).toBeGreaterThan(2.7);
    expect(probe.durationSeconds).toBeLessThan(3.2);
    expect(probe.hasAudio).toBe(true);

    const [r1, , b1] = await rgbAt(result.bytes, "0.7");
    expect(b1).toBeGreaterThan(r1 + 100);
    const end = await rgbAt(result.bytes, "2.7");
    expect(Math.min(...end)).toBeGreaterThan(230);
  }, 180_000);
});
