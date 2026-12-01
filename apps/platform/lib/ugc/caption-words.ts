/*
 * Captions say the SCRIPT, timed by the transcript. A transcriber hears
 * "WizeLens" as "wise lens"; the script is what the person approved, so its
 * words win and the transcript only supplies when each word is said.
 * Each line is its own speaker, so a caption never runs across two lines.
 * Pure: words and line spans in, words out.
 */
import type { CaptionWord } from "@/db/schema/voice";

export type LineSpan = { id: string; text: string; startMs: number; endMs: number };

const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Which line each transcript word falls in, by its midpoint. */
function inLine(words: CaptionWord[], span: LineSpan): CaptionWord[] {
  return words.filter((w) => {
    const mid = (w.startMs + w.endMs) / 2;
    return mid >= span.startMs && mid < span.endMs;
  });
}

/** Edit-distance alignment: for each script token, the transcript word it matches, or -1. */
export function align(tokens: string[], heard: string[]): number[] {
  const a = tokens.map(norm), b = heard.map(norm);
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  const match = new Array<number>(a.length).fill(-1);
  for (let i = a.length, j = b.length; i > 0 && j > 0; ) {
    if (d[i][j] === d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) match[--i] = --j;
    else if (d[i][j] === d[i - 1][j] + 1) i--;
    else j--;
  }
  return match;
}

function lev(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/** How much closer `token` gets to `heard` words when the leftovers join them. */
const gain = (token: string, alone: CaptionWord[], joined: CaptionWord[]) =>
  lev(norm(token), alone.map((w) => norm(w.text)).join("")) - lev(norm(token), joined.map((w) => norm(w.text)).join(""));

/**
 * Heard words no token matched ("wise" + "lens" for "WizeLens") widen the
 * neighbouring token they spell better, so its caption is on screen while it is said.
 */
function absorbLeftovers(out: CaptionWord[], tokens: string[], heard: CaptionWord[], match: number[]) {
  const timedAt = match.map((j, i) => ({ i, j })).filter((m) => m.j >= 0);
  timedAt.forEach((m, k) => {
    const prev = timedAt[k - 1];
    if (prev && prev.i === m.i - 1 && m.j > prev.j + 1) {
      const gap = heard.slice(prev.j + 1, m.j);
      const toPrev = gain(tokens[prev.i], [heard[prev.j]], [heard[prev.j], ...gap]);
      const toNext = gain(tokens[m.i], [heard[m.j]], [...gap, heard[m.j]]);
      if (toNext > toPrev) out[m.i].startMs = gap[0].startMs;
      else out[prev.i].endMs = gap.at(-1)!.endMs;
    }
    if (!prev && m.i === 0 && m.j > 0) out[0].startMs = heard[0].startMs;
  });
  const last = timedAt.at(-1);
  if (last && last.i === tokens.length - 1 && last.j < heard.length - 1) out[last.i].endMs = heard.at(-1)!.endMs;
}

/** Times for every token: matched ones from the transcript, the rest spread between neighbours. */
function timed(tokens: string[], heard: CaptionWord[], match: number[], span: LineSpan): CaptionWord[] {
  const out = tokens.map((text, i) => {
    const w = match[i] >= 0 ? heard[match[i]] : null;
    return { text, startMs: w?.startMs ?? NaN, endMs: w?.endMs ?? NaN, speaker: span.id };
  });
  absorbLeftovers(out, tokens, heard, match);
  for (let i = 0; i < out.length; ) {
    if (!Number.isNaN(out[i].startMs)) { i++; continue; }
    let k = i;
    while (k < out.length && Number.isNaN(out[k].startMs)) k++;
    const from = i > 0 ? out[i - 1].endMs : heard[0]?.startMs ?? span.startMs;
    const to = k < out.length ? out[k].startMs : heard.at(-1)?.endMs ?? span.endMs;
    const step = Math.max(0, to - from) / (k - i);
    for (let n = i; n < k; n++) Object.assign(out[n], { startMs: Math.round(from + step * (n - i)), endMs: Math.round(from + step * (n - i + 1)) });
    i = k;
  }
  return out;
}

/** The script's words with the transcript's timings, one speaker per line. */
export function scriptWords(heard: CaptionWord[], spans: LineSpan[]): CaptionWord[] {
  return spans.flatMap((span) => {
    const tokens = span.text.split(/\s+/).filter(Boolean);
    const mine = inLine(heard, span);
    return timed(tokens, mine, align(tokens, mine.map((w) => w.text)), span);
  });
}
