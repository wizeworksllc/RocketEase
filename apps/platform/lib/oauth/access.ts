import "server-only";
import { auth } from "@/lib/auth";
import type { OAuthGrant } from "@/db/schema/oauth";
import { GRANT_CLAIM, MCP_SCOPE, mcpResources } from "./constants";
import { openGrant } from "./grants";

type Claims = { sub?: unknown; scope?: unknown; aud?: unknown; client_id?: unknown; [GRANT_CLAIM]?: unknown };

/** The token was made for our MCP server (or names no resource, from older apps) and has its scope. */
export function fitsMcp(c: Claims): boolean {
  const scopes = typeof c.scope === "string" ? c.scope.split(" ") : [];
  const aud = c.aud === undefined ? [] : Array.isArray(c.aud) ? c.aud : [c.aud];
  const ours = new Set(mcpResources());
  return scopes.includes(MCP_SCOPE) && aud.every((a) => typeof a === "string" && ours.has(a));
}

/** The open grant behind an app's access token. Null when the token, its grant, or the match between them is gone. */
export async function grantOfToken(token: string): Promise<(OAuthGrant & { appName: string }) | null> {
  const claims = (await auth.api.rkeOAuthVerify({ body: { token } })) as Claims | null;
  const id = claims?.[GRANT_CLAIM];
  if (!claims || !fitsMcp(claims) || typeof id !== "string") return null;
  const grant = await openGrant(id);
  return grant && grant.userId === claims.sub && grant.clientId === claims.client_id ? grant : null;
}
