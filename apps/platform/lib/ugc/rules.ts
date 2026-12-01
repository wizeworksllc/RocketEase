/*
 * The rules of a UGC video, pure so they test without a database.
 *
 * A line is either SAID ON CAMERA (the presenter performs it) or said over a
 * cutaway (a library picture or clip). A cutaway with nothing picked is
 * performed too, so no line is ever silent and no line is ever skipped.
 */
import type { ConsentScope } from "@/db/schema/voice";
import type { Presenter, UgcLine } from "@/db/schema/ugc";
import { decideConsent, type ConsentDecision, type UsageScope } from "@/lib/media/voice/policy";

export const UGC_ASPECT = "9:16";
export const UGC_PLACEMENTS = ["meta_reels_9x16", "tiktok_infeed_9x16", "youtube_shorts_9x16"] as const;
export const MAX_LINES = 12;
export const MAX_LINE_CHARS = 280;
/** A second or two of slack on top of the 60 s a Reel or Short allows. */
export const MAX_SCRIPT_SECONDS = 60;
/**
 * An ESTIMATE, labelled so. ElevenLabs v4 "Brian" said 19 words in 6.6 s
 * (2.9/s) on 2026-11-30; 2.75 keeps a little slack for slower voices.
 */
export const WORDS_PER_SECOND = 2.75;

export const isPerformed = (line: Pick<UgcLine, "speaker" | "cutawayAssetId">) => line.speaker === "presenter" || !line.cutawayAssetId;

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

/** Seconds a line will take to say. Rounded up: an estimate must not undersell. */
export const estimateSeconds = (text: string) => Math.max(1, Math.ceil(words(text) / WORDS_PER_SECOND));

/** Seconds for several lines, rounded ONCE: rounding each line adds half a second per line. */
export const totalSeconds = (texts: string[]) => (texts.length ? Math.max(1, Math.ceil(texts.reduce((n, t) => n + words(t), 0) / WORDS_PER_SECOND)) : 0);

/** Every reason a script cannot be made yet, in the order a person fixes them. */
export function scriptIssues(lines: UgcLine[]): string[] {
  const issues: string[] = [];
  if (lines.length === 0) issues.push("Add at least one line.");
  if (lines.length > MAX_LINES) issues.push(`Use at most ${MAX_LINES} lines.`);
  lines.forEach((l, i) => {
    if (!l.text.trim()) issues.push(`Line ${i + 1} is empty.`);
    if (l.text.length > MAX_LINE_CHARS) issues.push(`Line ${i + 1} is longer than ${MAX_LINE_CHARS} characters.`);
  });
  if (!lines.some((l) => isPerformed(l))) issues.push("At least one line must be said on camera.");
  const seconds = totalSeconds(lines.map((l) => l.text));
  if (seconds > MAX_SCRIPT_SECONDS) issues.push(`This script runs about ${seconds} seconds. Keep it under ${MAX_SCRIPT_SECONDS}.`);
  return issues;
}

/** A synthetic presenter is nobody, so it needs no consent; a likeness does. */
export function presenterConsent(p: Presenter, usage: UsageScope, now: Date): ConsentDecision {
  // Retiring a synthetic presenter must stick too; decideConsent waves "stock" through.
  if (p.revokedAt && p.revokedAt <= now) return { allowed: false, code: "revoked", message: `“${p.label}” was retired and can't present again.` };
  return decideConsent({ ...p, kind: p.kind === "synthetic" ? "stock" : "likeness" }, usage, now);
}

/** What a clip of this presenter may be used for. */
export const presenterScope = (p: Pick<Presenter, "kind" | "scope">): ConsentScope => (p.kind === "synthetic" ? "both" : p.scope);
