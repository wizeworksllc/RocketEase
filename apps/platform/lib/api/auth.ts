import "server-only";
import { can, type Capability } from "@/lib/authz";
import type { WorkspaceRole } from "@/db/schema/app";
import { authenticateCaller, type Caller, type CallerWorkspace } from "./caller";
import { ApiError, forbidden, invalid, notFound } from "./errors";

export { API_RATE_LIMIT } from "./caller";

/** Which workspace a call is about: its id or its name, URI-encoded. Needed only when the caller has several. */
export const WORKSPACE_HEADER = "x-rocketease-workspace";

/** Everything a /api/v1 route may act on: one workspace, as one person, with one scope set. */
export type ApiContext = {
  keyId: string;
  keyName: string;
  organizationId: string;
  workspaceId: string;
  workspaceName: string;
  timezone: string;
  /** The key's creator, or the person who connected the app. Every write is audited as them. */
  actorUserId: string;
  role: WorkspaceRole;
  grants: string[];
  scopes: Capability[];
};

function wantedWorkspace(req: Request): string | null {
  const raw = req.headers.get(WORKSPACE_HEADER)?.trim();
  if (!raw) return null;
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    throw invalid(`${WORKSPACE_HEADER} must be URI-encoded.`);
  }
}

/** The one workspace a call is about. Never guesses between several. */
export function pickWorkspace(caller: Caller, wanted: string | null): CallerWorkspace {
  const names = caller.workspaces.map((w) => `${w.name} (${w.id})`).join(", ");
  if (!wanted) {
    if (caller.workspaces.length === 1) return caller.workspaces[0];
    throw invalid(`This connection covers several workspaces. Say which one: ${names}.`);
  }
  const byId = caller.workspaces.find((w) => w.id === wanted);
  if (byId) return byId;
  const byName = caller.workspaces.filter((w) => w.name.toLowerCase() === wanted.toLowerCase());
  if (byName.length === 1) return byName[0];
  if (byName.length > 1) throw invalid(`More than one workspace has that name. Use the id: ${names}.`);
  throw notFound(`No such workspace here. This connection covers: ${names}.`);
}

/** Authenticates the caller and settles which workspace the call is about. */
export async function authenticateApi(req: Request): Promise<ApiContext> {
  const caller = await authenticateCaller(req);
  const ws = pickWorkspace(caller, wantedWorkspace(req));
  return {
    keyId: caller.id,
    keyName: caller.name,
    organizationId: ws.organizationId,
    workspaceId: ws.id,
    workspaceName: ws.name,
    timezone: ws.timezone,
    actorUserId: caller.userId,
    role: ws.role,
    grants: ws.grants,
    scopes: caller.scopes,
  };
}

/**
 * Deny wins twice: the key or app must carry the scope AND its person must still
 * hold the capability. `policy`/`assigned` capabilities are resolved by the
 * caller exactly as a server action resolves them.
 */
export function requireScope(ctx: ApiContext, cap: Capability, resolved?: { policyAllows?: boolean; isAssigned?: boolean }) {
  if (!ctx.scopes.includes(cap)) throw forbidden(`This key or app is not scoped for ${cap}.`);
  if (!can({ role: ctx.role, grants: ctx.grants }, cap, resolved)) throw forbidden(`The key's owner can no longer do ${cap} in this workspace.`);
}

/** Optional `Idempotency-Key`, namespaced per key so two agents can reuse the same string. */
export function idempotencyKey(ctx: ApiContext, req: Request): string | null {
  const raw = req.headers.get("idempotency-key")?.trim();
  if (!raw) return null;
  if (raw.length > 200) throw new ApiError(400, "invalid_request", "Idempotency-Key must be 200 characters or fewer.");
  return `api:${ctx.keyId}:${raw}`;
}
