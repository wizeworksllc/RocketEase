/*
 * Real libass, per look: each position lands in its own band and nowhere else,
 * the clean box is actually drawn, and the word highlight reaches the pixels.
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { specFor } from "@/lib/media/canvas/specs";
import { ffmpegPath, run, toolsAvailable } from "@/lib/media/ffmpeg";
import { withScratch } from "@/lib/media/scratch";
import { CAPTION_POSITIONS, DEFAULT_CAPTION_LOOK, type CaptionLook, type CaptionPosition } from "@/lib/media/plan/types";
import { styleForPlacement } from "./ass";
import { burnCaptions } from "./burn";
import type { Cue } from "./cues";

const tools = await toolsAvailable();

const W = 270;
const H = 480;
const spec = { ...specFor("meta_reels_9x16"), width: W, height: H };
const CUES: Cue[] = [{ startMs: 0, endMs: 1500, lines: ["two words"], words: [{ text: "two", startMs: 0, endMs: 700 }, { text: "words", startMs: 700, endMs: 1500 }] }];

const sourceVideo = (colour: string) =>
  withScratch("look-src", async (dir) => {
    await run(ffmpegPath(), ["-hide_banner", "-nostdin", "-y", "-f", "lavfi", "-i", `color=c=${colour}:s=${W}x${H}:d=2`, "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "src.mp4"], { cwd: dir, timeoutMs: 60_000 });
    return readFile(join(dir, "src.mp4"));
  });

async function burnedFrame(look: CaptionLook, colour = "black", at = "0.3") {
  const style = styleForPlacement(spec, {}, look);
  const burned = await burnCaptions({ video: await sourceVideo(colour), cues: CUES, style, width: W, height: H, sourceExtension: ".mp4" });
  if (!burned.ok) throw new Error(burned.reason);
  const png = await withScratch("look-frame", async (dir) => {
    await writeFile(join(dir, "v.mp4"), burned.bytes);
    await run(ffmpegPath(), ["-hide_banner", "-nostdin", "-y", "-ss", at, "-i", "v.mp4", "-frames:v", "1", "f.png"], { cwd: dir, timeoutMs: 60_000 });
    return readFile(join(dir, "f.png"));
  });
  return { png, style };
}

/** Rows [top, top+height) of the frame, where a caption at this position must land. */
function band(position: CaptionPosition, font: number, marginV: number) {
  const h = font * 3;
  if (position === "top") return { top: marginV, height: h };
  if (position === "bottom") return { top: H - marginV - h, height: h };
  return { top: Math.round(H / 2 - h / 2), height: h };
}

/** Cropped to a buffer first: `stats()` reads the input, not the extract. */
const bandStats = async (png: Buffer, b: { top: number; height: number }) =>
  sharp(await sharp(png).extract({ left: 0, top: b.top, width: W, height: b.height }).png().toBuffer()).stats();

describe.skipIf(!tools.ffmpeg)("burned caption looks", () => {
  it.each(CAPTION_POSITIONS)("%s draws in its own band and in no other", async (position) => {
    const { png, style } = await burnedFrame({ ...DEFAULT_CAPTION_LOOK, position });
    for (const other of CAPTION_POSITIONS) {
      const otherStyle = styleForPlacement(spec, {}, { ...DEFAULT_CAPTION_LOOK, position: other });
      const max = (await bandStats(png, band(other, style.fontSizePx, otherStyle.marginVerticalPx))).channels[0].max;
      if (other === position) expect(max).toBeGreaterThan(200);
      else expect(max).toBe(0);
    }
  }, 120_000);

  it("clean draws its dark box over bright footage", async () => {
    const { png, style } = await burnedFrame({ ...DEFAULT_CAPTION_LOOK, style: "clean" }, "white");
    const b = band("bottom", style.fontSizePx, style.marginVerticalPx);
    expect((await bandStats(png, b)).channels[0].min).toBeLessThan(150);
  }, 120_000);

  it("word by word lights the spoken word in the highlight colour", async () => {
    const { png } = await burnedFrame({ ...DEFAULT_CAPTION_LOOK, style: "word" });
    const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let yellow = 0;
    for (let i = 0; i < data.length; i += info.channels) if (data[i] > 200 && data[i + 1] > 150 && data[i + 2] < 90) yellow++;
    expect(yellow).toBeGreaterThan(5);
  }, 120_000);
});
