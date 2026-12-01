/*
 * Word-by-word captions: one ASS event per spoken word, the whole cue on
 * screen each time, the current word recoloured. Timings come from the words
 * the cue already carries — nothing here is estimated.
 */
import type { Cue, CueWord } from "./cues";

export type TimedText = { startMs: number; endMs: number; text: string };

/** `&HBBGGRR&` — the inline override form, which has no alpha byte. */
export function assOverrideColour(hex: string): string {
  const v = hex.replace("#", "");
  const full = v.length === 3 ? [...v].map((c) => c + c).join("") : v;
  return `&H${full.slice(4, 6)}${full.slice(2, 4)}${full.slice(0, 2)}&`.toUpperCase();
}

/** Split the cue's words across its wrapped lines, or null if they disagree. */
function wordsByLine(cue: Cue): CueWord[][] | null {
  const words = cue.words ?? [];
  const out: CueWord[][] = [];
  let i = 0;
  for (const line of cue.lines) {
    const row: CueWord[] = [];
    while (i < words.length && row.map((w) => w.text).join(" ") !== line) row.push(words[i++]);
    if (row.map((w) => w.text).join(" ") !== line) return null;
    out.push(row);
  }
  return i === words.length && words.length > 0 ? out : null;
}

type Render = { word: (text: string) => string; highlight: (text: string) => string };

/** Each word holds the highlight until the next one starts, so nothing flickers. */
export function wordEvents(cue: Cue, render: Render): TimedText[] | null {
  const rows = wordsByLine(cue);
  if (!rows) return null;
  const flat = rows.flat();
  const events: TimedText[] = [];
  flat.forEach((current, n) => {
    const startMs = Math.max(cue.startMs, n === 0 ? cue.startMs : current.startMs);
    const endMs = Math.min(cue.endMs, n === flat.length - 1 ? cue.endMs : flat[n + 1].startMs);
    if (endMs <= startMs) return;
    const text = rows.map((row) => row.map((w) => (w === current ? render.highlight(w.text) : render.word(w.text))).join(" ")).join("\\N");
    events.push({ startMs, endMs, text });
  });
  return events;
}
