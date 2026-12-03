import "server-only";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { approvalDecision, approvalRequest } from "@/db/schema/approvals";

/** The newest reviewer comment per post, so a sent-back post always says what to change. */
export async function latestReviewNotes(itemIds: string[]): Promise<Map<string, string | null>> {
  const latest = new Map<string, string | null>();
  if (!itemIds.length) return latest;
  const rows = await db
    .select({ itemId: approvalRequest.contentItemId, comment: approvalDecision.comment })
    .from(approvalDecision)
    .innerJoin(approvalRequest, eq(approvalRequest.id, approvalDecision.requestId))
    .where(inArray(approvalRequest.contentItemId, itemIds))
    .orderBy(desc(approvalDecision.createdAt));
  for (const r of rows) if (!latest.has(r.itemId)) latest.set(r.itemId, r.comment);
  return latest;
}
