import { and, count, eq, gt, isNull, lt, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { contentItem } from "@/db/schema/content";
import { needsReview } from "./query";

/** The numbers on the tabs and the rail, all read through the same live filter as the grid. */
export async function libraryCounts(workspaceId: string, live: SQL) {
  const [kinds, folders, drafts, expiring, review] = await Promise.all([
    db.select({ kind: asset.kind, n: count() }).from(asset).where(live).groupBy(asset.kind),
    db.select({ folderId: asset.folderId, n: count() }).from(asset).where(live).groupBy(asset.folderId),
    db.select({ n: count() }).from(contentItem).where(and(eq(contentItem.workspaceId, workspaceId), isNull(contentItem.deletedAt), eq(contentItem.status, "draft"))),
    db.select({ n: count() }).from(asset).where(and(live, lt(asset.rightsExpiresAt, sql`now() + interval '30 days'`), gt(asset.rightsExpiresAt, sql`now() - interval '1 day'`))),
    db.select({ n: count() }).from(asset).where(and(live, needsReview())),
  ]);
  const ofKind = (k: string) => Number(kinds.find((r) => r.kind === k)?.n ?? 0);
  return {
    total: kinds.reduce((a, r) => a + Number(r.n), 0),
    images: ofKind("image"),
    videos: ofKind("video"),
    drafts: Number(drafts[0]?.n ?? 0),
    expiring: Number(expiring[0]?.n ?? 0),
    review: Number(review[0]?.n ?? 0),
    inFolder: (id: string) => Number(folders.find((c) => c.folderId === id)?.n ?? 0),
  };
}
