/*
 * What to do about one take (a line's voice, or its on-camera clip).
 *
 * Pure. The job rows for a take share a base key; a retry after a failure
 * adds a suffix, so the unique key index never blocks it and the earlier
 * failure stays on record.
 */
import type { MediaJobState } from "@/db/schema/media";

export type TakeJob = { idempotencyKey: string; state: MediaJobState; assetIds: string[]; errorNote: string | null; finishedAt: Date | null };

export type TakeDecision =
  | { kind: "start"; key: string }
  | { kind: "wait" }
  | { kind: "done"; assetId: string }
  | { kind: "failed"; reason: string };

/**
 * `renderStartedAt` is when a person last pressed "Make video". A failure
 * from before that press is retried once; a failure after it stops the run.
 */
export function decideTake(baseKey: string, jobs: TakeJob[], renderStartedAt: Date | null): TakeDecision {
  const mine = jobs.filter((j) => j.idempotencyKey === baseKey || j.idempotencyKey.startsWith(`${baseKey}_`));
  const latest = [...mine].sort((a, b) => attemptOf(b.idempotencyKey) - attemptOf(a.idempotencyKey))[0];
  if (!latest) return { kind: "start", key: baseKey };
  if (latest.state === "queued" || latest.state === "running") return { kind: "wait" };
  if (latest.state === "succeeded" && latest.assetIds[0]) return { kind: "done", assetId: latest.assetIds[0] };

  const stale = renderStartedAt && latest.finishedAt && latest.finishedAt < renderStartedAt;
  if (stale) return { kind: "start", key: `${baseKey}_${attemptOf(latest.idempotencyKey) + 1}` };
  return { kind: "failed", reason: latest.errorNote ?? (latest.state === "succeeded" ? "The model returned no file." : "The model could not make this take.") };
}

const attemptOf = (key: string) => {
  const m = /_(\d+)$/.exec(key.replace(/^ugc_(vo|pf)_[0-9a-f]{32}/, ""));
  return m ? Number(m[1]) : 0;
};
