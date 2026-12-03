/*
 * Loader for "Make with AI" › Picture and Video: what is offered here, what
 * it costs in credits, the brand's brief, library photos, and a job's result.
 */
import { notStockPortrait } from "@/lib/ugc/stock-filter";
import "server-only";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { formatCredits } from "@/lib/ai/usage/credits";
import { loadBrandKit } from "@/lib/brand/load";
import { previewJob } from "@/lib/media/jobs";
import { takeCredits } from "@/lib/media/take-prep";
import { jobView, madeFiles, type JobView, type MadeFile } from "@/lib/make/job";
import { presignGet } from "@/lib/storage";
import type { JobKind } from "@rocketease/media";
import type { QuickData } from "@/components/make/quick/types";

/** `quantity` is seconds for a clip and pictures for a still; a still has no duration, and asking for one rules out every model. */
function cost(jobKind: JobKind, quantity: number): string | null {
  const still = jobKind === "scene_still";
  const p = previewJob({ jobKind, prompt: "estimate", durationSeconds: still ? undefined : quantity, count: still ? quantity : 1, aspect: "9:16" });
  if ("error" in p) return null;
  const credits = takeCredits(p.model.key, quantity);
  return credits === null ? null : `about ${formatCredits(credits)} credits`;
}

async function photos(workspaceId: string) {
  const rows = await db
    .select({ id: asset.id, fileName: asset.fileName, key: asset.storageKey })
    .from(asset)
    .where(and(eq(asset.workspaceId, workspaceId), eq(asset.kind, "image"), eq(asset.uploadStatus, "ready"), isNull(asset.deletedAt), notStockPortrait(workspaceId)))
    .orderBy(desc(asset.createdAt))
    .limit(24);
  return Promise.all(rows.map(async (r) => ({ id: r.id, fileName: r.fileName, kind: "image" as const, url: await presignGet(r.key).catch(() => null) })));
}

async function brief(workspaceId: string) {
  const kit = await loadBrandKit(workspaceId).catch(() => null);
  const name = kit?.identity.displayName.trim() ?? "";
  const line = kit?.identity.oneLiner.trim() ?? "";
  return name && line ? `${name}: ${line}` : line || name;
}

export async function loadQuick(workspaceId: string, kind: "picture" | "video", sp: { job?: string; made?: string }): Promise<QuickData> {
  const [library, brandBrief] = await Promise.all([photos(workspaceId), brief(workspaceId)]);
  let job: JobView = null;
  let made: MadeFile[] = [];
  if (sp.job) job = await jobView(workspaceId, sp.job);
  if (sp.made) made = await madeFiles(workspaceId, sp.made.split(",").slice(0, 4));
  return {
    workspaceId, kind, brandBrief, library, job, made,
    costs: { picture: cost("scene_still", 1), clip5: cost("broll", 5), clip10: cost("broll", 10) },
  };
}
