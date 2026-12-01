/*
 * Loader for Presenters: the saved ones, the portraits made from a
 * description in the last 30 days that nobody has named yet, and the library
 * pictures a real person's likeness or consent evidence can come from.
 */
import { and, desc, eq, gte, inArray, isNull, like } from "drizzle-orm";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { mediaJob } from "@/db/schema/media";
import { hasFeature } from "@/lib/features";
import { canGenerate } from "@/lib/media/jobs";
import { requireWorkspace } from "@/lib/session";
import { presignGet } from "@/lib/storage";
import { listPresenters } from "@/lib/ugc/presenters";
import { PORTRAIT_KEY_PREFIX } from "@/lib/ugc/portrait";
import { voiceOptions } from "@/lib/ugc/voices";
import type { LibraryPick } from "@/components/ugc/types";
import type { PendingPortrait, PresentersData } from "@/components/ugc/presenters/types";
import { presenterCards } from "../[ugcId]/load";

const RECENT_MS = 30 * 24 * 3600 * 1000;
/** A failure is news for a day, then clutter. */
const FAILED_MS = 24 * 3600 * 1000;
const url = (key: string | null | undefined) => (key ? presignGet(key).catch(() => null) : Promise.resolve(null));

async function portraits(workspaceId: string, used: Set<string>): Promise<PendingPortrait[]> {
  const jobs = await db
    .select({ id: mediaJob.id, state: mediaJob.state, assetIds: mediaJob.assetIds, errorNote: mediaJob.errorNote, createdAt: mediaJob.createdAt })
    .from(mediaJob)
    .where(and(eq(mediaJob.workspaceId, workspaceId), like(mediaJob.idempotencyKey, `${PORTRAIT_KEY_PREFIX}%`), gte(mediaJob.createdAt, new Date(Date.now() - RECENT_MS))))
    .orderBy(desc(mediaJob.createdAt))
    .limit(12);
  const ids = jobs.flatMap((j) => j.assetIds).filter((id) => !used.has(id));
  const files = ids.length ? await db.select({ id: asset.id, key: asset.storageKey }).from(asset).where(and(inArray(asset.id, ids), isNull(asset.deletedAt))) : [];
  const keyOf = new Map(files.map((f) => [f.id, f.key]));
  const out: PendingPortrait[] = [];
  for (const j of jobs) {
    if (j.state === "succeeded") {
      for (const id of j.assetIds) if (keyOf.has(id)) out.push({ jobId: j.id, assetId: id, state: "ready", url: await url(keyOf.get(id)), error: null });
    } else if (j.state === "queued" || j.state === "running") out.push({ jobId: j.id, assetId: null, state: "making", url: null, error: null });
    else if (j.state === "failed" && Date.now() - j.createdAt.getTime() < FAILED_MS) out.push({ jobId: j.id, assetId: null, state: "failed", url: null, error: j.errorNote });
  }
  return out;
}

async function pictures(workspaceId: string): Promise<LibraryPick[]> {
  const rows = await db
    .select({ id: asset.id, fileName: asset.fileName, kind: asset.kind, key: asset.storageKey })
    .from(asset)
    .where(and(eq(asset.workspaceId, workspaceId), eq(asset.kind, "image"), eq(asset.uploadStatus, "ready"), isNull(asset.deletedAt)))
    .orderBy(desc(asset.createdAt))
    .limit(60);
  return Promise.all(rows.map(async (r) => ({ id: r.id, fileName: r.fileName, kind: "image" as const, url: await url(r.key) })));
}

export async function loadPresenters(workspaceId: string): Promise<PresentersData | null> {
  const ctx = await requireWorkspace(workspaceId);
  if (!(await hasFeature(ctx.workspace.organizationId, "media.generation"))) return null;
  const rows = await listPresenters(workspaceId);
  const used = new Set(rows.map((r) => r.portraitAssetId));
  const [cards, pending, library] = await Promise.all([presenterCards(workspaceId, rows.filter((r) => !r.revokedAt), "organic"), portraits(workspaceId, used), pictures(workspaceId)]);
  return {
    workspaceId,
    isOwner: ctx.workspace.role === "owner",
    presenters: cards,
    retired: rows.filter((r) => r.revokedAt).map((r) => ({ id: r.id, label: r.label, reason: r.revokedReason })),
    pending,
    library,
    voices: voiceOptions(),
    canPortrait: canGenerate("scene_still"),
  };
}
