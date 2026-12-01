/*
 * The prompt that drafts a UGC script, and the reader for what comes back.
 *
 * Pure: calls nothing. The person edits every line before anything is spent.
 *
 * One rule is not negotiable: a presenter is a PRESENTER, not a customer. The
 * FTC's 2024 rule on fake reviews and testimonials covers AI-generated ones,
 * so the script never has the presenter claim to have bought, used or got
 * results from the product unless the brief says that is who they are.
 */
import type { Prompt } from "@/lib/ai/prompts";
import { SAFETY_RULES } from "@/lib/ai/prompts";
import { brandVoicePrompt, type BrandVoice } from "@/lib/ai/brand-voice";
import { parseJson } from "@/lib/ai/generator/parse";
import type { UgcBrief, UgcLine } from "@/db/schema/ugc";
import { ANGLES, type Angle } from "./angles";
import { MAX_LINE_CHARS, MAX_LINES, WORDS_PER_SECOND } from "./rules";

export { ANGLES, ANGLE_LABELS, SCRIPT_SECONDS, type Angle } from "./angles";

const RULES = [
  "The first line is the hook: under 12 words, specific, and something a person would actually say out loud. No greeting, no brand name first.",
  "Write the way people talk to a phone camera: short sentences, contractions, plain words. No hashtags, no emoji, no stage directions, no sound effects.",
  "The presenter is a presenter, not a customer. Never write that they bought, used, tried or got results from the product, and never write a review or testimonial, unless the brief says the presenter is that person.",
  "Every line's \"text\" is SPOKEN out loud, word for word, by the voice. Never put a description of a picture in \"text\".",
  "Mark a line as \"cutaway\" when the viewer should see the product while the voice keeps talking. Put what to show in \"show\" (never spoken). Every other line is \"presenter\". At least half the lines are \"presenter\".",
  "The last line is one clear, low-pressure call to action taken from the brief. Do not invent an offer, price, discount or deadline.",
  `Each line is one or two sentences and under ${MAX_LINE_CHARS} characters. Use at most ${MAX_LINES} lines.`,
].map((r) => `- ${r}`).join("\n");

export function ugcScriptPrompt(brief: UgcBrief, voice: BrandVoice, brand: string): Prompt {
  const words = Math.round(brief.seconds * WORDS_PER_SECOND);
  const angle = ANGLES[brief.angle as Angle] ?? ANGLES.problem_solution;
  return {
    system: [
      "You write scripts for short user-generated-content (UGC) style video ads: one person talking to a phone camera, cut with shots of the product.",
      brandVoicePrompt(voice),
      brand ? `What the brand has approved:\n${brand}` : "",
      `Safety:\n${SAFETY_RULES}`,
      `Script rules:\n${RULES}`,
      'Return only JSON: {"title": string, "lines": [{"speaker": "presenter" | "cutaway", "text": string, "show"?: string}]}',
    ].filter(Boolean).join("\n\n"),
    user: [
      `Product: ${brief.product}`,
      `Audience: ${brief.audience || "not stated"}`,
      `Angle: ${angle}`,
      `Length: about ${brief.seconds} seconds, so no more than ${words} spoken words in total. Fewer lines is better than rushed lines.`,
    ].join("\n"),
    maxTokens: 1200,
  };
}

const newId = () => Math.random().toString(36).slice(2, 10);

/** A description of a picture, not something a person says ("WizeLens on screen, showing…"). */
const STAGE_DIRECTION = /^\s*[[(]|\bon[- ]screen\b|^(shot of|close[- ]up|cut to|b-?roll|screen recording)\b/i;

const wordCount = (t: string) => t.split(/\s+/).filter(Boolean).length;

/**
 * Models write long. The length the person picked wins: middle lines go,
 * longest first, until it fits (with 15% slack). The hook and the call to action stay.
 */
export function fitLength(lines: UgcLine[], seconds: number): UgcLine[] {
  const budget = Math.ceil(seconds * WORDS_PER_SECOND * 1.15);
  const out = [...lines];
  while (out.length > 2 && out.reduce((n, l) => n + wordCount(l.text), 0) > budget) {
    const middle = out.slice(1, -1);
    const longest = middle.reduce((a, b) => (wordCount(b.text) > wordCount(a.text) ? b : a));
    out.splice(out.indexOf(longest), 1);
  }
  return out;
}

/** The script, or null when the reply was not one. Nothing is guessed to fill a gap. */
export function readUgcScript(raw: string, seconds?: number): { title: string; lines: UgcLine[] } | null {
  const parsed = parseJson<{ title?: unknown; lines?: unknown }>(raw);
  if (!parsed || !Array.isArray(parsed.lines)) return null;
  const lines: UgcLine[] = [];
  for (const l of parsed.lines.slice(0, MAX_LINES)) {
    const text = typeof l?.text === "string" ? l.text.trim().slice(0, MAX_LINE_CHARS) : "";
    if (!text || STAGE_DIRECTION.test(text)) continue;
    lines.push({ id: newId(), speaker: l.speaker === "cutaway" ? "cutaway" : "presenter", text });
  }
  if (lines.length === 0) return null;
  if (seconds) lines.splice(0, lines.length, ...fitLength(lines, seconds));
  // The hook is said to camera: a cutaway as the first frame loses the face that stops the scroll.
  lines[0] = { ...lines[0], speaker: "presenter" };
  const title = typeof parsed.title === "string" && parsed.title.trim() ? parsed.title.trim().slice(0, 120) : lines[0].text.slice(0, 60);
  return { title, lines };
}
