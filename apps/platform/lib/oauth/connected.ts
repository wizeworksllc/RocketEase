import "server-only";
import { and, desc, eq, exists, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { oauthClient, oauthConsent, user } from "@/db/schema/auth";
import { workspaceMembership } from "@/db/schema/app";
import { oauthGrant } from "@/db/schema/oauth";
import { scopeLabel } from "@/lib/api/scopes";
import { hasCapability, type WorkspaceContext } from "@/lib/session";
import { formatInZone } from "@/lib/time";
import { mcpAddress } from "./constants";
import { coversWorkspace } from "./coverage";

export type ConnectedApp = { id: string; name: string; host: string | null; workspaces: string; canDo: string; allowedBy: string; allowedAt: string; lastUsedAt: string | null; mine: boolean };
export type AiAppsData = { address: string; apps: ConnectedApp[]; seesAll: boolean };
export const EMPTY_AI_APPS: AiAppsData = { address: "", apps: [], seesAll: false };

function hostOf(uris: string[] | null): string | null {
  const uri = uris?.[0];
  return uri && URL.canParse(uri) ? new URL(uri).host || null : null;
}

/** Open, consented grants: the viewer's own, and (for admins) every one a member of this workspace gave. */
async function openGrants(ctx: WorkspaceContext, seesAll: boolean) {
  const consented = db.select({ one: sql`1` }).from(oauthConsent).where(eq(oauthConsent.referenceId, oauthGrant.id));
  const memberHere = db.select({ one: sql`1` }).from(workspaceMembership).where(and(eq(workspaceMembership.workspaceId, ctx.workspace.id), eq(workspaceMembership.userId, oauthGrant.userId), isNull(workspaceMembership.deactivatedAt)));
  const mine = eq(oauthGrant.userId, ctx.session.user.id);
  const rows = await db
    .select({ g: oauthGrant, app: oauthClient.name, uris: oauthClient.redirectUris, by: user.name })
    .from(oauthGrant)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthGrant.clientId))
    .innerJoin(user, eq(user.id, oauthGrant.userId))
    .where(and(isNull(oauthGrant.revokedAt), exists(consented), seesAll ? or(mine, exists(memberHere)) : mine))
    .orderBy(desc(oauthGrant.createdAt));
  return rows.filter((r) => r.g.userId === ctx.session.user.id || coversWorkspace(r.g, ctx.workspace.id));
}

/** Names only workspaces the viewer is in. For someone else's app that is this one: the rest is not theirs to know. */
function workspaceText(ctx: WorkspaceContext, g: Parameters<typeof coversWorkspace>[0], mine: boolean): string {
  if (!mine) return ctx.workspace.name;
  const names = ctx.workspaces.filter((w) => coversWorkspace(g, w.id)).map((w) => w.name);
  if (g.allWorkspaces && !g.excludedWorkspaceIds.length) return "All workspaces, and new ones";
  return names.join(", ") || "None you can open now";
}

/** Settings › AI apps. */
export async function aiAppsData(ctx: WorkspaceContext): Promise<AiAppsData> {
  const seesAll = hasCapability(ctx.workspace, "workspace.settings");
  const stamp = (d: Date, time = false) => formatInZone(d, ctx.workspace.timezone, { month: "short", day: "numeric", ...(time ? { hour: "numeric", minute: "2-digit" } : {}) });
  const rows = await openGrants(ctx, seesAll);
  const apps = rows.map(({ g, app, uris, by }) => {
    const mine = g.userId === ctx.session.user.id;
    return { id: g.id, name: app ?? "An app", host: hostOf(uris), workspaces: workspaceText(ctx, g, mine), canDo: g.scopes.map(scopeLabel).join(", "), allowedBy: mine ? "You" : by, allowedAt: stamp(g.createdAt), lastUsedAt: g.lastUsedAt ? stamp(g.lastUsedAt, true) : null, mine };
  });
  return { address: mcpAddress(), apps, seesAll };
}
