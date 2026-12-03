/*
 * Photos → a short silent video, for a photo post that gets library music (M15.4).
 * Timing is lib/music/slides-timing.ts. Every photo is fitted inside a 9:16 frame on
 * black — never cropped, never stretched. The music is mixed on afterwards by the
 * same mixer a video post uses. No AI, so no credits beyond the music itself.
 */
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DEFAULT_TIMEOUT_MS, ffmpegPath, run } from "@/lib/media/ffmpeg";
import { SLIDESHOW, secondsPerPhoto } from "./slides-timing";

export { SLIDESHOW, secondsPerPhoto } from "./slides-timing";

/** The ffmpeg arguments, separate so the graph is tested without running ffmpeg. */
export function slideshowArgs(inputs: string[], seconds: number, out: string): string[] {
  const { width: w, height: h, fps } = SLIDESHOW;
  const fit = `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:black,setsar=1,fps=${fps},format=yuv420p`;
  const chains = inputs.map((_, i) => `[${i}:v]${fit},trim=duration=${seconds},setpts=PTS-STARTPTS[v${i}]`);
  const joined = `${inputs.map((_, i) => `[v${i}]`).join("")}concat=n=${inputs.length}:v=1:a=0[out]`;
  return [
    "-v", "error", "-y",
    ...inputs.flatMap((p) => ["-loop", "1", "-t", String(seconds), "-i", p]),
    "-filter_complex", [...chains, joined].join(";"),
    "-map", "[out]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-r", String(fps),
    "-movflags", "+faststart", out,
  ];
}

export type Slideshow = { ok: true; bytes: Buffer; seconds: number } | { ok: false; reason: string };

export async function renderSlideshow(photos: { bytes: Buffer; fileName: string }[], bpm: number | null): Promise<Slideshow> {
  if (!photos.length) return { ok: false, reason: "This post has no photos to make a video from." };
  const each = secondsPerPhoto(bpm);
  const dir = await mkdtemp(join(process.env.MEDIA_SCRATCH_DIR || tmpdir(), "rke-slides-"));
  try {
    const inputs = await Promise.all(photos.map(async (p, i) => {
      const path = join(dir, `${i}-${p.fileName.replace(/[^\w.-]/g, "_")}`);
      await writeFile(path, p.bytes);
      return path;
    }));
    const out = join(dir, "slides.mp4");
    await run(ffmpegPath(), slideshowArgs(inputs, each, out), { timeoutMs: DEFAULT_TIMEOUT_MS });
    return { ok: true, bytes: await readFile(out), seconds: Number((each * photos.length).toFixed(3)) };
  } catch {
    return { ok: false, reason: "The photos could not be made into a video." };
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
