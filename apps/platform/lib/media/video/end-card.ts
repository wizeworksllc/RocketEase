/*
 * The end card as ffmpeg filter text. Pure, so the timing is tested without
 * an encode.
 *
 * The last frame of the cut is HELD (tpad clone) while the card fades in over
 * it. An opaque card is then a dissolve; a `last_frame` card is a dark scrim
 * with type over the held picture. One path for both. The speech is padded
 * with silence, so the card never cuts a word and never plays a stray one.
 */
export type EndCardClip = { png: Buffer; fadeMs: number; holdMs: number };

export type EndCardGraph = { chains: string[]; videoLabel: string; totalMs: number };

const s = (ms: number) => (ms / 1000).toFixed(3);

/** Arguments for the card input: the PNG looped for the whole output. */
export function endCardInputArgs(card: EndCardClip, bodyMs: number, fps: number): string[] {
  return ["-loop", "1", "-framerate", String(fps), "-t", s(bodyMs + card.fadeMs + card.holdMs), "-i", "card.png"];
}

export function endCardGraph(videoLabel: string, cardIndex: number, bodyMs: number, card: EndCardClip): EndCardGraph {
  const tail = card.fadeMs + card.holdMs;
  return {
    chains: [
      // A second of slack: a body a frame short of the plan must not end the hold early.
      `[${videoLabel}]tpad=stop_mode=clone:stop_duration=${s(tail + 1000)}[ecbody]`,
      `[${cardIndex}:v]format=rgba,fade=t=in:st=${s(bodyMs)}:d=${s(card.fadeMs)}:alpha=1[eccard]`,
      `[ecbody][eccard]overlay=0:0,format=yuv420p[ecout]`,
    ],
    videoLabel: "ecout",
    totalMs: bodyMs + tail,
  };
}

/** Silence after the last word, for exactly as long as the card shows. */
export const padAudio = (label: string) => ({ chain: `[${label}]apad[ecaudio]`, label: "ecaudio" });
