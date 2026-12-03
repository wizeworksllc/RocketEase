import { and, desc, eq, inArray, type SQL } from "drizzle-orm";
import type { AssetCard } from "@/components/library-screen";
import { db } from "@/db";
import { user } from "@/db/schema/auth";
import { asset, assetRendition } from "@/db/schema/assets";
import { mediaJob } from "@/db/schema/media";
import { presignGet } from "@/lib/storage";
import type { Usage } from "./query";

type Asset = typeof asset.$inferSelect;
type Rendition = typeof assetRendition.$inferSelect;
type Job = { modelKey: string; credits: string | null; reason: string | null };
export type CardRow = { a: Asset; uploader: string | null };
export type CardContext = { usage: Usage; tagById: Map<string, string> };

export const cardRows = (where: SQL) =>
  db.select({ a: asset, uploader: user.name }).from(asset).leftJoin(user, eq(user.id, asset.uploadedByUserId)).where(where);

/** What a generated file cost the CUSTOMER, in credits; vendor dollars stay off this screen (docs/bugs/B-004). */
function generationOf(a: Asset, job: Job | undefined): AssetCard["generation"] {
  if (!job) return a.generatedByAi ? { model: "AI-generated", credits: null, reason: null } : null;
  // numeric() comes back as a string; null stays null rather than becoming 0.
  return { model: job.modelKey, credits: job.credits === null ? null : Number(job.credits), reason: job.reason };
}

async function toCard({ a, uploader }: CardRow, rends: Rendition[], job: Job | undefined, ctx: CardContext): Promise<AssetCard> {
  const mine = rends.filter((r) => r.assetId === a.id);
  const thumb = mine.find((r) => r.kind === "thumb");
  const preview = mine.find((r) => r.kind === "preview");
  const ready = a.uploadStatus === "ready";
  return {
    id: a.id, kind: a.kind, fileName: a.fileName, title: a.title, altText: a.altText, caption: a.caption, mimeType: a.mimeType, bytes: a.bytes, width: a.width, height: a.height,
    durationSeconds: a.durationSeconds, uploadStatus: a.uploadStatus, scanStatus: a.scanStatus, scanNote: a.scanNote, processingError: a.processingError, rightsNote: a.rightsNote,
    rightsExpiresAt: a.rightsExpiresAt?.toISOString() ?? null, rightsScope: a.rightsScope, folderId: a.folderId, tags: a.tagIds.map((id) => ctx.tagById.get(id)).filter((n): n is string => Boolean(n)),
    thumbUrl: thumb ? await presignGet(thumb.storageKey) : ready && a.kind === "image" ? await presignGet(a.storageKey) : null,
    previewUrl: preview ? await presignGet(preview.storageKey) : null,
    originalUrl: ready ? await presignGet(a.storageKey, 3600, a.fileName) : null,
    renditions: mine.map((r) => ({ kind: r.kind, width: r.width, height: r.height, bytes: r.bytes })),
    usedIn: ctx.usage.get(a.id) ?? {},
    createdAt: a.createdAt.toISOString(), uploadedBy: uploader,
    generation: generationOf(a, job),
    referenceKind: a.referenceKind ?? null,
  };
}

/** Cards for a set of rows, with their renditions and the job each was made by. */
export async function buildCards(rows: CardRow[], ctx: CardContext): Promise<AssetCard[]> {
  const ids = rows.map((r) => r.a.id);
  const jobIds = rows.map((r) => r.a.mediaJobId).filter((v): v is string => Boolean(v));
  const [rends, jobs] = await Promise.all([
    ids.length ? db.select().from(assetRendition).where(inArray(assetRendition.assetId, ids)) : [],
    jobIds.length ? db.select({ id: mediaJob.id, modelKey: mediaJob.modelKey, credits: mediaJob.credits, reason: mediaJob.modelReason }).from(mediaJob).where(inArray(mediaJob.id, jobIds)) : [],
  ]);
  const jobById = new Map(jobs.map((j) => [j.id, j]));
  return Promise.all(rows.map((r) => toCard(r, rends, r.a.mediaJobId ? jobById.get(r.a.mediaJobId) : undefined, ctx)));
}

/** The five newest files for the Recent uploads card. */
export async function recentCards(live: SQL) {
  const recent = await db.select({ a: asset }).from(asset).where(live).orderBy(desc(asset.createdAt)).limit(5);
  const thumbs = recent.length ? await db.select().from(assetRendition).where(and(inArray(assetRendition.assetId, recent.map((r) => r.a.id)), eq(assetRendition.kind, "thumb"))) : [];
  return Promise.all(recent.map(async ({ a }) => {
    const t = thumbs.find((r) => r.assetId === a.id);
    return { id: a.id, fileName: a.fileName, bytes: a.bytes, createdAt: a.createdAt.toISOString(), thumbUrl: t ? await presignGet(t.storageKey) : null };
  }));
}
