/*
 * A voice copy as the dialog shows it: being made, ready, or failed in the
 * vendor's words — and its spoken lines as playable files. Read from the jobs
 * themselves, so there is no second status to fall out of step.
 * Workspace-scoped: another workspace's id reads as missing.
 */
import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { mediaJob } from "@/db/schema/media";
import { voice } from "@/db/schema/voice";
import { presignGet } from "@/lib/storage";

export type LineView = { state: "working" } | { state: "done"; url: string | null } | { state: "failed"; reason: string };
export type VoiceCopyView = {
  label: string; state: "making" | "ready" | "failed"; reason: string | null; test: LineView | null;
  /** What the voice picker stores once the copy is ready. */
  pair: { modelKey: string; vendorVoice: string } | null;
  scope: "organic" | "paid" | "both"; expiresAt: string | null; linkedToFace: boolean;
};

export async function lineView(workspaceId: string, jobId: string): Promise<LineView | null> {
  const [job] = await db.select({ state: mediaJob.state, assetIds: mediaJob.assetIds, errorNote: mediaJob.errorNote })
    .from(mediaJob).where(and(eq(mediaJob.id, jobId), eq(mediaJob.workspaceId, workspaceId)));
  if (!job) return null;
  if (job.state === "failed" || job.state === "cancelled") return { state: "failed", reason: job.errorNote ?? "The voice model returned nothing." };
  if (job.state !== "succeeded" || !job.assetIds[0]) return { state: "working" };
  const [file] = await db.select({ key: asset.storageKey }).from(asset)
    .where(and(eq(asset.id, job.assetIds[0]), eq(asset.workspaceId, workspaceId), isNull(asset.deletedAt)));
  return { state: "done", url: file ? await presignGet(file.key).catch(() => null) : null };
}

export async function voiceCopyView(workspaceId: string, voiceId: string): Promise<VoiceCopyView | null> {
  const [v] = await db.select().from(voice).where(and(eq(voice.id, voiceId), eq(voice.workspaceId, workspaceId)));
  if (!v) return null;
  const base = { label: v.label, scope: v.scope, expiresAt: v.expiresAt?.toISOString() ?? null, linkedToFace: Boolean(v.presenterId), reason: null, test: null, pair: null };
  if (v.remoteVoiceId) {
    const test = v.testJobId ? await lineView(workspaceId, v.testJobId) : null;
    const pair = v.modelKey ? { modelKey: v.modelKey, vendorVoice: v.remoteVoiceId } : null;
    return { ...base, state: "ready", test, pair };
  }
  const made = v.cloneJobId ? await lineView(workspaceId, v.cloneJobId) : null;
  if (made?.state === "failed") return { ...base, state: "failed", reason: made.reason };
  return { ...base, state: "making" };
}
