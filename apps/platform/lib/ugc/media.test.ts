/*
 * Runs the real ffmpeg steps with a real tone, because the mock voice is a
 * silent file and a silent pipeline and a broken one look the same.
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { ffmpegPath, run, toolsAvailable } from "@/lib/media/ffmpeg";
import { probeBuffer } from "@/lib/media/probe";
import { withScratch } from "@/lib/media/scratch";
import { joinSpeech, makeCutaway } from "./media";

// Module scope: `skipIf` is evaluated during collection, before any hook runs.
const tools = await toolsAvailable();
const SIZE = { width: 270, height: 480 };

const tone = (seconds: number, hz = 440) =>
  withScratch("ugc-tone", async (dir) => {
    await run(ffmpegPath(), ["-hide_banner", "-nostdin", "-y", "-f", "lavfi", "-i", `sine=frequency=${hz}:duration=${seconds}`, "-c:a", "libmp3lame", "t.mp3"], { cwd: dir, timeoutMs: 60_000 });
    return readFile(join(dir, "t.mp3"));
  });

/** Integrated loudness in LUFS: -70 is silence. */
const loudness = (bytes: Buffer, ext: string) =>
  withScratch("ugc-lufs", async (dir) => {
    await writeFile(join(dir, `in.${ext}`), bytes);
    const { stderr } = await run(ffmpegPath(), ["-hide_banner", "-nostdin", "-i", `in.${ext}`, "-af", "ebur128", "-f", "null", "-"], { cwd: dir, timeoutMs: 60_000 });
    return Number(/I:\s+(-?[\d.]+) LUFS/.exec(stderr.split("Summary:").at(-1) ?? "")?.[1]);
  });

describe.skipIf(!tools.ffmpeg)("UGC ffmpeg steps", () => {
  it("makes a cutaway that carries the line's voice for exactly the shot", async () => {
    const png = await sharp({ create: { width: 400, height: 300, channels: 3, background: "#336699" } }).png().toBuffer();
    const r = await makeCutaway("image", { bytes: png, extension: "png" }, { bytes: await tone(2), extension: "mp3" }, 1500, SIZE);
    if (!r.ok) throw new Error(r.reason);
    const { probe } = await probeBuffer(r.bytes, "cut.mp4");
    expect(probe.width).toBe(SIZE.width);
    expect(probe.height).toBe(SIZE.height);
    expect(probe.durationSeconds).toBeGreaterThan(1.4);
    expect(probe.durationSeconds).toBeLessThan(1.6);
    expect(await loudness(r.bytes, "mp4")).toBeGreaterThan(-40);
  }, 120_000);

  it("pads short lines and cuts long ones to their shots", async () => {
    const r = await joinSpeech([{ bytes: await tone(0.5), extension: "mp3" }, { bytes: await tone(3, 660), extension: "mp3" }], [1200, 800]);
    if (!r.ok) throw new Error(r.reason);
    const { probe } = await probeBuffer(r.bytes, "speech.mp3");
    expect(probe.durationSeconds).toBeGreaterThan(1.9);
    expect(probe.durationSeconds).toBeLessThan(2.15);
    expect(await loudness(r.bytes, "mp3")).toBeGreaterThan(-40);
  }, 120_000);
});
