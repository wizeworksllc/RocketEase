import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { apiKey } from "@/db/schema/api";
import { workspace, workspaceMembership, type WorkspaceRole } from "@/db/schema/app";
import type { Capability } from "@/lib/authz";
import { grantOfToken } from "@/lib/oauth/access";
import { ACCESS_TOKEN_PREFIX } from "@/lib/oauth/constants";
import { coversWorkspace } from "@/lib/oauth/coverage";
import { rateLimit } from "@/lib/reports/rate-limit";
import { ApiError, forbidden, unauthorized } from "./errors";
import { bearerFrom, hashApiKey } from "./keys";

/** Requests per key or connected app per minute. In-memory and per process (lib/reports/rate-limit.ts). */
export const API_RATE_LIMIT = 120;

export type CallerWorkspace = { id: string; name: string; timezone: string; organizationId: string; role: WorkspaceRole; grants: string[] };

/** Who is calling: an API key (one workspace) or an AI app a person connected (one or more). */
export type Caller = { id: string; name: string; userId: string; scopes: Capability[]; workspaces: CallerWorkspace[] };

function limit(id: string) {
  const res = rateLimit(`api:${id}`, API_RATE_LIMIT, 60_000);
  if (!res.ok) throw new ApiError(429, "rate_limited", `Too many requests (${API_RATE_LIMIT}/minute).`, { "retry-after": String(res.retryAfterSeconds) });
}

async function keyCaller(raw: string): Promise<Caller> {
  const row = await db.query.apiKey.findFirst({ where: and(eq(apiKey.keyHash, hashApiKey(raw)), isNull(apiKey.revokedAt)) });
  if (!row) throw unauthorized("Invalid or revoked API key.");
  limit(row.id);
  await db.update(apiKey).set({ lastUsedAt: new Date() }).where(eq(apiKey.id, row.id));

  const ws = await db.query.workspace.findFirst({ where: and(eq(workspace.id, row.workspaceId), isNull(workspace.archivedAt)) });
  if (!ws) throw forbidden("This key's workspace is archived.");
  if (!row.createdByUserId) throw forbidden("This key has no owner. Create a new one.");
  const member = await db.query.workspaceMembership.findFirst({
    where: and(eq(workspaceMembership.workspaceId, row.workspaceId), eq(workspaceMembership.userId, row.createdByUserId), isNull(workspaceMembership.deactivatedAt)),
  });
  if (!member) throw forbidden("The person who created this key no longer has access to the workspace.");
  const only = { id: row.workspaceId, name: ws.name, timezone: ws.timezone, organizationId: row.organizationId, role: member.role, grants: member.grants };
  return { id: row.id, name: row.name, userId: row.createdByUserId, scopes: row.scopes as Capability[], workspaces: [only] };
}

async function appCaller(token: string): Promise<Caller> {
  const grant = await grantOfToken(token);
  if (!grant) throw unauthorized("This connection has ended. Connect the app again.");
  limit(grant.id);
  const rows = await db
    .select({ id: workspace.id, name: workspace.name, timezone: workspace.timezone, organizationId: workspace.organizationId, role: workspaceMembership.role, grants: workspaceMembership.grants })
    .from(workspaceMembership)
    .innerJoin(workspace, eq(workspace.id, workspaceMembership.workspaceId))
    .where(and(eq(workspaceMembership.userId, grant.userId), isNull(workspaceMembership.deactivatedAt), isNull(workspace.archivedAt)))
    .orderBy(workspace.name);
  const workspaces = rows.filter((w) => coversWorkspace(grant, w.id));
  if (!workspaces.length) throw forbidden("The person who connected this app no longer has access to its workspaces.");
  return { id: `app_${grant.id}`, name: grant.appName, userId: grant.userId, scopes: grant.scopes as Capability[], workspaces };
}

/**
 * Bearer authentication for the API and the MCP server. The live membership is
 * read on every call, so a demoted or removed person narrows or stops the
 * key or app at once, without any revocation.
 */
export async function authenticateCaller(req: Request): Promise<Caller> {
  const raw = bearerFrom(req.headers.get("authorization"));
  if (!raw) throw unauthorized("Sign in, or send an API key as `Authorization: Bearer rke_…`.");
  return raw.startsWith(ACCESS_TOKEN_PREFIX) ? appCaller(raw) : keyCaller(raw);
}
