/*
 * The music mix as a filtergraph string — pure, so it is testable without ffmpeg.
 *
 * Input 0 is the post's video, input 1 the licensed track already SEEKED to the
 * chosen start (`-ss` on the input). The PICTURE decides the length: both sounds
 * are padded and the output is cut at the video's probed length with `-t`, so a
 * short track ends in silence instead of ending the video, and a long one is cut.
 * The music fades in and out so the cut never clicks.
 */
import { volumeDb } from "./choice";

export const TARGET_LUFS = -14;
const FADE_IN_S = 0.3;
const FADE_OUT_S = 1.2;

export type MixGraphInput = {
  videoSeconds: number;
  /** False when the video has no sound of its own. */
  videoHasAudio: boolean;
  musicVolume: number;
  videoVolume: number;
};

export type MixGraph = { filter: string; outLabel: string };

const gain = (db: number) => Number((10 ** (db / 20)).toFixed(6));

export function buildMixGraph(i: MixGraphInput): MixGraph | null {
  const musicDb = volumeDb(i.musicVolume);
  const videoDb = i.videoHasAudio ? volumeDb(i.videoVolume) : null;
  if (musicDb === null && videoDb === null) return null;

  const parts: string[] = [];
  const labels: string[] = [];
  if (musicDb !== null) {
    const fadeAt = Math.max(0, Number((i.videoSeconds - FADE_OUT_S).toFixed(3)));
    parts.push(`[1:a]aresample=48000,volume=${gain(musicDb)},afade=t=in:st=0:d=${FADE_IN_S},afade=t=out:st=${fadeAt}:d=${FADE_OUT_S},apad[music]`);
    labels.push("music");
  }
  if (videoDb !== null) {
    parts.push(`[0:a]aresample=48000,volume=${gain(videoDb)},apad[body]`);
    labels.push("body");
  }
  const mixed = labels.length === 1 ? labels[0] : "mixed";
  // normalize=0: amix's default would halve each input and make the mix quieter than either alone.
  if (labels.length > 1) parts.push(`${labels.map((l) => `[${l}]`).join("")}amix=inputs=${labels.length}:duration=longest:normalize=0[mixed]`);
  parts.push(`[${mixed}]atrim=0:${i.videoSeconds},loudnorm=I=${TARGET_LUFS}:TP=-1.5:LRA=11[aout]`);
  return { filter: parts.join(";"), outLabel: "aout" };
}
