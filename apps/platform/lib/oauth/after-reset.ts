import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { apiKey } from "@/db/schema/api";
import { audit } from "@/lib/audit";
import { endGrantsOfUser } from "./grants";

/** A password reset ends every connected app and every API key the person made. */
export async function cutOffAfterReset(userId: string): Promise<void> {
  await endGrantsOfUser(userId);
  const keys = await db.update(apiKey).set({ revokedAt: new Date() }).where(and(eq(apiKey.createdByUserId, userId), isNull(apiKey.revokedAt))).returning();
  // A script that stops needs a reason its workspace can find in the audit log.
  await Promise.all(keys.map((k) => audit({ action: "api_key.revoke", actorUserId: userId, organizationId: k.organizationId, workspaceId: k.workspaceId, targetType: "api_key", targetId: k.id, summary: { before: { name: k.name, prefix: k.prefix }, note: "Password reset" } })));
}
