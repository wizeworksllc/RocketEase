/*
 * Post title suggestions. Pure: the generator is injected, so the prompt, the
 * parsing and the fallback are testable without a model or a database.
 */
import { deriveTitle, TITLE_MAX, type TitleContext } from "@/lib/content-title";
import { brandVoicePrompt, type BrandVoice } from "./brand-voice";
import { SAFETY_RULES, type Prompt } from "./prompts";

export type TitleSource = "ai" | "derived";
export type TitleSuggestion = { title: string; source: TitleSource; note?: string };
type Generator = (prompt: Prompt) => Promise<{ text: string } | { error: string }>;

export function titlePrompt(input: { text: string; current?: string; voice: BrandVoice; brand?: string }): Prompt {
  const system = [
    "You name social posts for a marketing team inside RocketEase. The name appears in the team's calendar and content list, and YouTube uses it as the video title.",
    "Rules:",
    SAFETY_RULES,
    brandVoicePrompt(input.voice),
    input.brand ?? "",
    "Return only the title on one line: no preamble, no quotation marks, no hashtags, no emoji, no full stop at the end.",
  ];
  const user = [
    `Write one title for the post below, at most ${TITLE_MAX} characters. Name what the post is about using only what it says.`,
    input.current ? `It must differ from the current title: ${input.current}` : "",
    "The post:",
    `"""${input.text}"""`,
  ];
  // Reasoning models spend completion tokens before answering, so this is not a one-line budget.
  return { system: system.filter(Boolean).join("\n\n"), user: user.filter(Boolean).join("\n\n"), maxTokens: 600 };
}

const QUOTES = /^["'“”‘’`]+|["'“”‘’`]+$/g;

/** The first non-empty line, without a "Title:" label or quotes, cut to TITLE_MAX. */
export function parseTitle(raw: string): string | null {
  const line = raw.split("\n").map((l) => l.trim()).find(Boolean);
  if (!line) return null;
  const clean = line.replace(/^\**title\**\s*:\s*/i, "").replace(/\.$/, "").replace(QUOTES, "").replace(/\.$/, "").trim();
  return clean ? deriveTitle(clean) : null;
}

/** Never fails: no text, no model or a bad answer all fall back to the derived title. */
export async function suggestTitleWith(input: { text: string; current?: string; voice: BrandVoice; brand?: string; ctx: TitleContext }, gen: Generator | null): Promise<TitleSuggestion> {
  const derived = deriveTitle(input.text, input.ctx);
  if (!gen || !input.text.trim()) return { title: derived, source: "derived" };
  const res = await gen(titlePrompt(input));
  if ("error" in res) return { title: derived, source: "derived", note: res.error };
  const title = parseTitle(res.text);
  if (!title || title === input.current) return { title: derived, source: "derived" };
  return { title, source: "ai" };
}
