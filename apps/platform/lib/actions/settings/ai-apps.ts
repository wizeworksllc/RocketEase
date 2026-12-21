"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { oauthClient } from "@/db/schema/auth";
import { oauthGrant } from "@/db/schema/oauth";
import { audit } from "@/lib/audit";
import { workspacePath } from "@/lib/nav";
import { coversWorkspace } from "@/lib/oauth/coverage";
import { endGrants, removeWorkspace } from "@/lib/oauth/grants";
import { requireCapability, requireWorkspace, type WorkspaceSummary } from "@/lib/session";
import { fail, guard, type ActionState } from "../content/shared";

const GONE = "That app is already disconnected.";

/** Ends a connected app: the person who allowed it ends it everywhere; an admin only takes it out of this workspace. */
export async function endAiApp(input: { workspaceId: string; grantId: string }): Promise<ActionState> {
  return guard(async () => {
    const ctx = await requireWorkspace(input.workspaceId);
    const userId = ctx.session.user.id;
    const [row] = await db
      .select({ g: oauthGrant, app: oauthClient.name })
      .from(oauthGrant)
      .innerJoin(oauthClient, eq(oauthClient.clientId, oauthGrant.clientId))
      .where(and(eq(oauthGrant.id, input.grantId), isNull(oauthGrant.revokedAt)));
    if (!row) return fail(GONE);
    const name = row.app ?? "The app";
    const mine = row.g.userId === userId;
    if (!mine) {
      await requireCapability(input.workspaceId, "workspace.settings");
      if (!coversWorkspace(row.g, input.workspaceId)) return fail(GONE);
      await removeWorkspace(row.g.id, input.workspaceId);
    } else {
      await db.transaction((tx) => endGrants(tx, [row.g.id]));
    }
    const touched: WorkspaceSummary[] = mine ? ctx.workspaces.filter((w) => coversWorkspace(row.g, w.id)) : [ctx.workspace];
    await Promise.all(touched.map((w) => audit({ action: "app.disconnect", actorUserId: userId, organizationId: w.organizationId, workspaceId: w.id, targetType: "oauth_grant", targetId: row.g.id, summary: { before: { app: name } } })));
    revalidatePath(workspacePath(input.workspaceId, "settings/ai-apps"));
    return { ok: mine ? `${name} is disconnected. It stopped at once.` : `${name} can no longer work in ${ctx.workspace.name}.` };
  });
}
