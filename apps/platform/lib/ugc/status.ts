/*
 * Where each line's takes stand, and what the video will cost.
 *
 * Read with the SAME keys and the SAME decision the worker uses (keys.ts,
 * takes.ts), so the page can never say "done" about a take the worker would
 * start again. Worker-safe: no server-only imports.
 */
import { and, eq, gte, inArray, isNull, like } from "drizzle-orm";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { mediaJob } from "@/db/schema/media";
import type { Presenter, UgcVideo } from "@/db/schema/ugc";
import { creditsForQuantity, parseCreditRates } from "@/lib/media/credit-rates";
import { performKey, voiceKey } from "./keys";
import { estimateSeconds, isPerformed, totalSeconds } from "./rules";
import { decideTake, type TakeDecision, type TakeJob } from "./takes";

export type TakeStatus = "todo" | "working" | "done" | "failed";
export type LineStatus = { lineId: string; voice: TakeStatus; camera: TakeStatus | null };

/**
 * Every UGC take job in the workspace since this video was created. A take
 * whose file was deleted from the library no longer counts as made, so the
 * next Make press makes it again instead of failing on a missing file.
 */
export async function loadTakeJobs(workspaceId: string, since: Date): Promise<TakeJob[]> {
  const jobs = await db
    .select({ idempotencyKey: mediaJob.idempotencyKey, state: mediaJob.state, assetIds: mediaJob.assetIds, errorNote: mediaJob.errorNote, finishedAt: mediaJob.finishedAt })
    .from(mediaJob)
    .where(and(eq(mediaJob.workspaceId, workspaceId), like(mediaJob.idempotencyKey, "ugc_%"), gte(mediaJob.createdAt, since)));
  const ids = jobs.flatMap((j) => j.assetIds);
  const live = ids.length ? new Set((await db.select({ id: asset.id }).from(asset).where(and(eq(asset.workspaceId, workspaceId), inArray(asset.id, ids), isNull(asset.deletedAt)))).map((r) => r.id)) : new Set<string>();
  return jobs.map((j) => {
    const kept = j.assetIds.filter((id) => live.has(id));
    const gone = j.state === "succeeded" && j.assetIds.length > 0 && kept.length === 0;
    return { ...j, assetIds: kept, errorNote: gone ? "Its file was deleted from the library." : j.errorNote };
  });
}

const statusOf = (d: TakeDecision): TakeStatus => (d.kind === "done" ? "done" : d.kind === "wait" ? "working" : d.kind === "failed" ? "failed" : "todo");

export async function lineStatuses(video: UgcVideo, face: Presenter | null): Promise<LineStatus[]> {
  if (!video.voiceModelKey || !video.vendorVoice) return video.lines.map((l) => ({ lineId: l.id, voice: "todo", camera: isPerformed(l) ? "todo" : null }));
  const jobs = await loadTakeJobs(video.workspaceId, video.createdAt);
  const voice = { modelKey: video.voiceModelKey, vendorVoice: video.vendorVoice };
  return video.lines.map((line) => {
    const said = decideTake(voiceKey(video.id, line.text, voice), jobs, video.renderStartedAt);
    if (!isPerformed(line)) return { lineId: line.id, voice: statusOf(said), camera: null };
    if (said.kind !== "done" || !face) return { lineId: line.id, voice: statusOf(said), camera: "todo" };
    const shown = decideTake(performKey(video.id, said.assetId, face), jobs, video.renderStartedAt);
    return { lineId: line.id, voice: "done", camera: statusOf(shown) };
  });
}

export type UgcEstimate = { seconds: number; cameraSeconds: number; credits: number | null };

/**
 * Before anything is made: seconds from word counts (an estimate, and labelled
 * one), credits from the deployment's own rates. Unpriced stays null, never 0.
 */
export function estimateUgc(lines: UgcVideo["lines"], voiceModelKey: string | null, performModelKey: string | null): UgcEstimate {
  const seconds = totalSeconds(lines.map((l) => l.text));
  // Each clip is billed in whole seconds, so the camera time rounds per line.
  const cameraSeconds = lines.filter((l) => isPerformed(l)).reduce((n, l) => n + estimateSeconds(l.text), 0);
  const rates = parseCreditRates(process.env.AI_MEDIA_CREDIT_RATES_JSON);
  const chars = lines.reduce((n, l) => n + l.text.trim().length, 0);
  const said = voiceModelKey ? creditsForQuantity(voiceModelKey, chars, rates) : null;
  const shown = performModelKey ? creditsForQuantity(performModelKey, cameraSeconds, rates) : null;
  return { seconds, cameraSeconds, credits: said === null || shown === null ? null : Math.ceil(said + shown) };
}
