/*
 * One media job as "Make with AI" shows it: working, done (with the file),
 * or failed (in the model's words). Workspace-scoped; an id from another
 * workspace reads as missing.
 */
import "server-only";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { mediaJob } from "@/db/schema/media";
import { presignGet } from "@/lib/storage";

export type MadeFile = { assetId: string; url: string | null; kind: "image" | "video" };
export type JobView = { state: "working" } | { state: "done"; files: MadeFile[] } | { state: "failed"; reason: string } | null;

export async function jobView(workspaceId: string, jobId: string): Promise<JobView> {
  const [job] = await db.select({ state: mediaJob.state, assetIds: mediaJob.assetIds, errorNote: mediaJob.errorNote }).from(mediaJob).where(and(eq(mediaJob.id, jobId), eq(mediaJob.workspaceId, workspaceId)));
  if (!job) return null;
  if (job.state === "failed" || job.state === "cancelled") return { state: "failed", reason: job.errorNote ?? "The model returned nothing." };
  if (job.state !== "succeeded") return { state: "working" };
  return { state: "done", files: await madeFiles(workspaceId, job.assetIds) };
}

export async function madeFiles(workspaceId: string, ids: string[]): Promise<MadeFile[]> {
  if (!ids.length) return [];
  const rows = await db.select({ id: asset.id, key: asset.storageKey, kind: asset.kind }).from(asset).where(and(eq(asset.workspaceId, workspaceId), inArray(asset.id, ids), isNull(asset.deletedAt)));
  return Promise.all(rows.map(async (r) => ({ assetId: r.id, url: await presignGet(r.key).catch(() => null), kind: r.kind === "video" ? "video" as const : "image" as const })));
}
