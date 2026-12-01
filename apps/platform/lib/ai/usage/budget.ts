/*
 * Allowance and hard cap. Product rule: no surprise bills — the cap is refused
 * at, not warned about. Until billing lands the plan lives in
 * `workspace.settings.ai`; the billing agent replaces `readAiLimits` only.
 */
import { formatInZone } from "@/lib/time";
import { roundCredits } from "./credits";

export const DEFAULT_AI_ALLOWANCE_CREDITS = 200;
/** A cap that isn't set is three times the allowance. */
export const AI_CAP_MULTIPLIER = 3;

export type AiLimits = { allowanceCredits: number; capCredits: number };
export type AiBudget = { allowed: boolean; used: number; allowance: number; cap: number; remaining: number; resetsAt: Date; timezone: string };

type WorkspaceLike = { settings?: Record<string, unknown> | null };

const credits = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null);

/** Credits an owner added for one month only ("YYYY-MM"), on top of the normal cap. */
export type ExtraCredits = { month: string; credits: number };

const aiBlob = (settings: Record<string, unknown> | null | undefined) => ((settings ?? {}).ai ?? {}) as Record<string, unknown>;

function extraFor(raw: Record<string, unknown>, month: string | undefined): number {
  const x = raw.extra as Partial<ExtraCredits> | undefined;
  return month && x?.month === month ? credits(x.credits) ?? 0 : 0;
}

/** Tolerant read: a hand-edited settings blob must never take AI offline. `month` adds that month's extra. */
export function readAiLimits(settings: Record<string, unknown> | null | undefined, month?: string): AiLimits {
  const raw = aiBlob(settings);
  const allowanceCredits = credits(raw.allowanceCredits) ?? DEFAULT_AI_ALLOWANCE_CREDITS;
  const configuredCap = credits(raw.capCredits);
  const cap = Math.max(allowanceCredits, configuredCap ?? allowanceCredits * AI_CAP_MULTIPLIER);
  return { allowanceCredits, capCredits: cap + extraFor(raw, month) };
}

/** Largest single raise, so a typo cannot open an unbounded month. */
export const MAX_RAISE_CREDITS = 100_000;

/**
 * The `settings.ai` after an owner raises the limit. "This month" adds to the
 * month's extra; "every month" moves the normal cap and clears the extra.
 */
export function raisedAiSettings(settings: Record<string, unknown> | null | undefined, input: { add: number; keep: boolean; month: string }): Record<string, unknown> {
  const raw = aiBlob(settings);
  const now = readAiLimits(settings, input.month).capCredits;
  if (input.keep) return { ...raw, capCredits: now + input.add, extra: undefined };
  return { ...raw, extra: { month: input.month, credits: extraFor(raw, input.month) + input.add } satisfies ExtraCredits };
}

export const allowanceFor = (ws: WorkspaceLike) => readAiLimits(ws.settings).allowanceCredits;
export const capFor = (ws: WorkspaceLike) => readAiLimits(ws.settings).capCredits;

export function budgetFrom(input: { used: number; limits: AiLimits; resetsAt: Date; timezone: string }): AiBudget {
  const used = roundCredits(input.used);
  const { allowanceCredits: allowance, capCredits: cap } = input.limits;
  return { allowed: used < cap, used, allowance, cap, remaining: roundCredits(Math.max(0, cap - used)), resetsAt: input.resetsAt, timezone: input.timezone };
}

export function aiCapMessage(resetsAt: Date, timezone: string): string {
  return `This workspace has used its AI credits for the month. Credits reset on ${formatInZone(resetsAt, timezone, { dateStyle: "long" })}.`;
}
