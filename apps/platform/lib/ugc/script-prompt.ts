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
  "Mark a line as \"cutaway\" when the words describe something the viewer should SEE, like the product on screen. Every other line is \"presenter\". At least half the lines are \"presenter\".",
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
      'Return only JSON: {"title": string, "lines": [{"speaker": "presenter" | "cutaway", "text": string}]}',
    ].filter(Boolean).join("\n\n"),
    user: [
      `Product: ${brief.product}`,
      `Audience: ${brief.audience || "not stated"}`,
      `Angle: ${angle}`,
      `Length: about ${brief.seconds} seconds, so about ${words} spoken words in total.`,
    ].join("\n"),
    maxTokens: 1200,
  };
}

const newId = () => Math.random().toString(36).slice(2, 10);

/** The script, or null when the reply was not one. Nothing is guessed to fill a gap. */
export function readUgcScript(raw: string): { title: string; lines: UgcLine[] } | null {
  const parsed = parseJson<{ title?: unknown; lines?: unknown }>(raw);
  if (!parsed || !Array.isArray(parsed.lines)) return null;
  const lines: UgcLine[] = [];
  for (const l of parsed.lines.slice(0, MAX_LINES)) {
    const text = typeof l?.text === "string" ? l.text.trim().slice(0, MAX_LINE_CHARS) : "";
    if (!text) continue;
    lines.push({ id: newId(), speaker: l.speaker === "cutaway" ? "cutaway" : "presenter", text });
  }
  if (lines.length === 0) return null;
  // The hook is said to camera: a cutaway as the first frame loses the face that stops the scroll.
  lines[0] = { ...lines[0], speaker: "presenter" };
  const title = typeof parsed.title === "string" && parsed.title.trim() ? parsed.title.trim().slice(0, 120) : lines[0].text.slice(0, 60);
  return { title, lines };
}
