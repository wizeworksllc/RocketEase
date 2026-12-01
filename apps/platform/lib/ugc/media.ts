/*
 * The two ffmpeg jobs a UGC cut needs before the ordinary assembly runs.
 *
 *   cutaway   a library picture or clip, carrying one spoken line as its sound
 *   speech    every line end to end, each padded to its shot, so captions line
 *             up with the picture exactly
 *
 * Each shot carries its own sound. The voice is never laid over the whole cut,
 * because a separate track drifts against lips; a clip's own audio cannot.
 * Arguments are built by pure functions so they test without running ffmpeg.
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { FFMPEG_UNAVAILABLE, MediaToolError, ffmpegPath, run, toolsAvailable } from "@/lib/media/ffmpeg";
import { withScratch } from "@/lib/media/scratch";

const TIMEOUT_MS = 300_000;
const FPS = 30;
const s = (ms: number) => (ms / 1000).toFixed(3);

export type Piece = { bytes: Buffer; extension: string };
export type MediaResult = { ok: true; bytes: Buffer } | { ok: false; reason: string };

/**
 * A still drifts in by 6% over the line: a static picture under a voice reads
 * as a mistake, a slow push reads as an edit. A clip loops if the line outlasts it.
 */
export function cutawayArgs(kind: "image" | "video", visual: string, voice: string, ms: number, size: { width: number; height: number }): string[] {
  const { width: w, height: h } = size;
  const frames = Math.max(1, Math.round((ms / 1000) * FPS));
  const fill = `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}`;
  const push = `zoompan=z='1+0.06*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${w}x${h}:fps=${FPS}`;
  const input = kind === "image" ? ["-loop", "1", "-framerate", String(FPS), "-i", visual] : ["-stream_loop", "-1", "-i", visual];
  const vf = kind === "image" ? `${fill},${push},format=yuv420p` : `${fill},fps=${FPS},format=yuv420p`;
  return [
    "-hide_banner", "-nostdin", "-y", ...input, "-i", voice,
    "-map", "0:v:0", "-map", "1:a:0", "-vf", vf,
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
    "-c:a", "aac", "-ar", "48000", "-ac", "2", "-b:a", "192k",
    "-t", s(ms), "cut.mp4",
  ];
}

/** Each line padded with silence, then cut, to exactly its shot's length. */
export function speechArgs(inputs: string[], shotMs: number[]): string[] {
  const chains = shotMs.map((ms, i) => `[${i}:a]aresample=48000,apad,atrim=0:${s(ms)},asetpts=N/SR/TB[a${i}]`);
  const join = `${shotMs.map((_, i) => `[a${i}]`).join("")}concat=n=${shotMs.length}:v=0:a=1[out]`;
  return [
    "-hide_banner", "-nostdin", "-y", ...inputs.flatMap((f) => ["-i", f]),
    "-filter_complex", [...chains, join].join(";"),
    "-map", "[out]", "-c:a", "libmp3lame", "-q:a", "2", "speech.mp3",
  ];
}

async function guarded(prefix: string, work: (dir: string) => Promise<Buffer>): Promise<MediaResult> {
  if (!(await toolsAvailable()).ffmpeg) return { ok: false, reason: FFMPEG_UNAVAILABLE };
  return withScratch(prefix, async (dir) => {
    try {
      return { ok: true, bytes: await work(dir) };
    } catch (err) {
      if (err instanceof MediaToolError) return { ok: false, reason: err.missing ? FFMPEG_UNAVAILABLE : `ffmpeg failed: ${err.message}` };
      throw err;
    }
  });
}

export function makeCutaway(kind: "image" | "video", visual: Piece, voice: Piece, ms: number, size: { width: number; height: number }) {
  return guarded("ugc-cutaway", async (dir) => {
    const v = `visual${visual.extension}`;
    const a = `voice${voice.extension}`;
    await writeFile(join(dir, v), visual.bytes);
    await writeFile(join(dir, a), voice.bytes);
    await run(ffmpegPath(), cutawayArgs(kind, v, a, ms, size), { cwd: dir, timeoutMs: TIMEOUT_MS });
    return readFile(join(dir, "cut.mp4"));
  });
}

export function joinSpeech(lines: Piece[], shotMs: number[]) {
  return guarded("ugc-speech", async (dir) => {
    const names = lines.map((l, i) => `line${i}${l.extension}`);
    await Promise.all(lines.map((l, i) => writeFile(join(dir, names[i]), l.bytes)));
    await run(ffmpegPath(), speechArgs(names, shotMs), { cwd: dir, timeoutMs: TIMEOUT_MS });
    return readFile(join(dir, "speech.mp3"));
  });
}
