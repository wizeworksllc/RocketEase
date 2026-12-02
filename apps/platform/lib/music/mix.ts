/*
 * Mixing a licensed track into a post's video with ffmpeg. The picture is
 * copied untouched; only the sound is re-encoded, at 48 kHz like every other
 * delivery file (lib/media/voice/mux.ts).
 */
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DEFAULT_TIMEOUT_MS, ffmpegPath, run } from "@/lib/media/ffmpeg";
import { DELIVERY_AUDIO_BITRATE, DELIVERY_SAMPLE_RATE } from "@/lib/media/voice/mux";
import { buildMixGraph } from "./mix-graph";

export type MixInput = {
  video: Buffer;
  videoSeconds: number;
  videoHasAudio: boolean;
  music: Buffer;
  musicFileName: string;
  startMs: number;
  musicVolume: number;
  videoVolume: number;
};

export type MixResult = { ok: true; bytes: Buffer } | { ok: false; reason: string };

export async function mixMusic(input: MixInput): Promise<MixResult> {
  const graph = buildMixGraph(input);
  if (!graph) return { ok: false, reason: "Both the music and the video's sound are turned all the way down." };

  const dir = await mkdtemp(join(process.env.MEDIA_SCRATCH_DIR || tmpdir(), "rke-music-"));
  try {
    const vPath = join(dir, "in.mp4");
    const mPath = join(dir, input.musicFileName);
    const outPath = join(dir, "out.mp4");
    await writeFile(vPath, input.video);
    await writeFile(mPath, input.music);
    await run(
      ffmpegPath(),
      [
        "-v", "error", "-y",
        "-i", vPath,
        "-ss", (input.startMs / 1000).toFixed(3), "-i", mPath,
        "-filter_complex", graph.filter,
        "-map", "0:v", "-map", `[${graph.outLabel}]`,
        "-c:v", "copy",
        "-c:a", "aac", "-ar", String(DELIVERY_SAMPLE_RATE), "-ac", "2", "-b:a", DELIVERY_AUDIO_BITRATE,
        "-t", input.videoSeconds.toFixed(3),
        "-movflags", "+faststart",
        outPath,
      ],
      { timeoutMs: DEFAULT_TIMEOUT_MS },
    );
    return { ok: true, bytes: await readFile(outPath) };
  } catch {
    return { ok: false, reason: "The music could not be mixed into this video." };
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
