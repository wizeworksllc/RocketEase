/*
 * A voice sample as the copy model gets it: one mono mp3.
 *
 * A browser records webm (Chrome) or mp4 (Safari), and MiniMax publishes no
 * list of formats it reads. So every sample is converted on the media worker,
 * through a real file because an mp4 cannot be read from a pipe.
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ffmpegPath, run } from "../ffmpeg";
import { withScratch } from "../scratch";

export const SAMPLE_MIME = "audio/mpeg";

/** Mono, 44.1 kHz, 128 kbps: small enough to send inline, clean enough to copy. */
export const sampleArgs = (input: string, output: string) => ["-y", "-i", input, "-vn", "-ac", "1", "-ar", "44100", "-b:a", "128k", "-f", "mp3", output];

export function toSampleMp3(bytes: Uint8Array): Promise<Uint8Array> {
  return withScratch("voice-sample", async (dir) => {
    const input = join(dir, "in");
    const output = join(dir, "out.mp3");
    await writeFile(input, bytes);
    await run(ffmpegPath(), sampleArgs(input, output));
    return new Uint8Array(await readFile(output));
  });
}
