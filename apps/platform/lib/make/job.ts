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

/** `ready` is false while the library still processes the file; Create only offers ready files. */
export type MadeFile = { assetId: string; url: string | null; kind: "image" | "video"; ready: boolean };
export type JobView = { state: "working" } | { state: "done"; files: MadeFile[] } | { state: "failed"; reason: string } | null;

export async function jobView(workspaceId: string, jobId: string): Promise<JobView> {
  const [job] = await db.select({ state: mediaJob.state, assetIds: mediaJob.assetIds, errorNote: mediaJob.errorNote }).from(mediaJob).where(and(eq(mediaJob.id, jobId), eq(mediaJob.workspaceId, workspaceId)));
  if (!job) return null;
  if (job.state === "failed" || job.state === "cancelled") return { state: "failed", reason: job.errorNote ?? "The model returned nothing." };
  if (job.state !== "succeeded") return { state: "working" };
  const files = await madeFiles(workspaceId, job.assetIds);
  if (files.some((f) => f.status === "failed")) return { state: "failed", reason: "The file was made but could not be processed for the library." };
  // "Use in a post" before the file is ready would open Create without it.
  if (files.some((f) => !f.ready)) return { state: "working" };
  return { state: "done", files };
}

export async function madeFiles(workspaceId: string, ids: string[]): Promise<(MadeFile & { status: string })[]> {
  if (!ids.length) return [];
  const rows = await db.select({ id: asset.id, key: asset.storageKey, kind: asset.kind, status: asset.uploadStatus }).from(asset).where(and(eq(asset.workspaceId, workspaceId), inArray(asset.id, ids), isNull(asset.deletedAt)));
  return Promise.all(rows.map(async (r) => ({ assetId: r.id, url: await presignGet(r.key).catch(() => null), kind: r.kind === "video" ? "video" as const : "image" as const, ready: r.status === "ready", status: r.status })));
}
