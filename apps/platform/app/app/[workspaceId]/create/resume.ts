import "server-only";
import { and, desc, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import type { ComposerAsset, ResumeItem } from "@/components/composer/types";
import { db } from "@/db";
import { contentItem } from "@/db/schema/content";
import { GROUP_STATUSES } from "@/lib/posts/groups";

/** "Pick up where you left off": the latest drafts and failed posts that have something in them. */
export async function resumeItems(workspaceId: string, assets: ComposerAsset[]): Promise<ResumeItem[]> {
  const rows = await db
    .select({ id: contentItem.id, title: contentItem.title, status: contentItem.status, updatedAt: contentItem.updatedAt, assetIds: contentItem.sharedAssetIds })
    .from(contentItem)
    .where(and(
      eq(contentItem.workspaceId, workspaceId), isNull(contentItem.deletedAt),
      inArray(contentItem.status, [...GROUP_STATUSES.drafts.filter((s) => s !== "canceled"), ...GROUP_STATUSES.failed]),
      or(ne(contentItem.sharedText, ""), sql`jsonb_array_length(${contentItem.sharedAssetIds}) > 0`),
    ))
    .orderBy(desc(contentItem.updatedAt))
    .limit(3);
  return rows.map((r) => ({ id: r.id, title: r.title, status: r.status, updatedAt: r.updatedAt.toISOString(), thumbUrl: assets.find((a) => a.id === r.assetIds[0])?.thumbUrl ?? null }));
}
