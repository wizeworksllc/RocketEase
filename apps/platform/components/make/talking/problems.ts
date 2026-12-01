/*
 * What stops "Make video" right now, in the order a person fixes it. Each
 * problem is one sentence and, where there is one, one fix. Pure, so the
 * wording is tested without a page.
 */
import type { UgcLine } from "@/db/schema/ugc";
import type { LineStatus } from "@/lib/ugc/status";
import type { Credits, FaceCard } from "./types";

export type Fix = "make" | "pickStock" | "write" | "raise";
export type Problem = { tone: "warning" | "error"; title: string; body: string; fix?: { label: string; action: Fix } };

export type ProblemInput = {
  lines: UgcLine[];
  issues: string[];
  face: FaceCard | null;
  hasVoice: boolean;
  canPerform: boolean;
  estimateCredits: number | null;
  credits: Credits | null;
  failed: string | null;
  statuses: LineStatus[];
  aiReady: boolean;
};

const n = (v: number) => Math.round(v).toLocaleString("en-US");

function setupProblems(p: ProblemInput): Problem[] {
  if (!p.canPerform) return [{ tone: "error", title: "Videos can't be made here yet", body: "No presenter model is set up in this deployment." }];
  const out: Problem[] = [];
  if (p.lines.length === 0) out.push({ tone: "warning", title: "There is no script yet", body: p.aiReady ? "Write it from step 1, or add a line." : "Add the lines the face says.", ...(p.aiReady ? { fix: { label: "Write it for me", action: "write" as const } } : {}) });
  else if (p.issues[0]) out.push({ tone: "warning", title: "The script needs a change", body: p.issues[0] });
  if (!p.face) out.push({ tone: "warning", title: "Pick a face", body: "Pick who says the script.", fix: { label: "Use Sam", action: "pickStock" } });
  else if (!p.face.usable) out.push({ tone: "warning", title: `“${p.face.label}” can't be used now`, body: `${p.face.reason} Pick a ready-made face instead.`, fix: { label: "Use Sam", action: "pickStock" } });
  if (!p.hasVoice) out.push({ tone: "warning", title: "Pick a voice", body: "Pick the voice the face speaks in." });
  return out;
}

function runProblems(p: ProblemInput): Problem[] {
  const out: Problem[] = [];
  if (p.estimateCredits !== null && p.credits && p.estimateCredits > p.credits.remaining) {
    out.push({ tone: "warning", title: "Not enough credits left", body: `This video needs about ${n(p.estimateCredits)} credits, and ${n(p.credits.remaining)} are left this month. A shorter script also costs less.`, fix: { label: "Raise my limit", action: "raise" } });
  }
  const bad = p.statuses.findIndex((s) => s.voice === "failed" || s.camera === "failed");
  if (bad >= 0) out.push({ tone: "error", title: `Line ${bad + 1} did not work`, body: "The other lines are kept. Only this line is made again.", fix: { label: `Try line ${bad + 1} again`, action: "make" } });
  else if (p.failed) out.push({ tone: "error", title: "We could not finish the video", body: `${p.failed} The lines already made are kept, so trying again costs only what is missing.`, fix: { label: "Try again", action: "make" } });
  return out;
}

export const problemsFor = (p: ProblemInput): Problem[] => [...setupProblems(p), ...runProblems(p)];

/** A problem in this list blocks the Make button; a failed run does not, since Make IS its fix. */
export const blocks = (list: Problem[]) => list.some((x) => x.fix?.action !== "make");
