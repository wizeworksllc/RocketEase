/* Shared by the auth config, the metadata routes and the MCP route. Pure: no db, no session. */

/** The one OAuth scope. What an app may do lives on its grant (db/schema/oauth.ts). */
export const MCP_SCOPE = "rocketease:mcp";
/** Refresh tokens, so an agent keeps working after the first hour. Always added at authorize. */
export const OFFLINE_SCOPE = "offline_access";
export const OAUTH_SCOPES = [MCP_SCOPE, OFFLINE_SCOPE];
/** The access token claim that names the grant. */
export const GRANT_CLAIM = "rke_grant";
export const ACCESS_TOKEN_PREFIX = "rke_at_";
export const REFRESH_TOKEN_PREFIX = "rke_rt_";
export const CONSENT_PAGE = "/connect-app";

const AUTH_BASE_PATH = "/api/auth";
const PRM = "/.well-known/oauth-protected-resource";
const trim = (url: string) => url.replace(/\/+$/, "");

export const appOrigin = () => trim(process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:5001");
/** The MCP server's own name in production (https://mcp.rocketease.com); unset elsewhere. */
const mcpOrigin = () => (process.env.MCP_URL ? trim(process.env.MCP_URL) : null);
export const issuer = () => `${appOrigin()}${AUTH_BASE_PATH}`;

/** The address people paste into Claude, ChatGPT or VS Code. */
export const mcpAddress = () => mcpOrigin() ?? `${appOrigin()}/api/mcp`;

/** Every address an app may name as the MCP resource. */
export function mcpResources(): string[] {
  const own = `${appOrigin()}/api/mcp`;
  const mcp = mcpOrigin();
  return mcp ? [own, mcp, `${mcp}/`, `${mcp}/mcp`] : [own];
}

const onMcpHost = (host: string | null) => {
  const mcp = mcpOrigin();
  return mcp !== null && host === new URL(mcp).host;
};

/** Where an app that got a 401 finds how to sign in (RFC 9728), on the host it called. */
export const resourceMetadataUrl = (host: string | null) => (onMcpHost(host) ? `${mcpOrigin()}${PRM}` : `${appOrigin()}${PRM}/api/mcp`);

/** The resource a metadata path names. `suffix` is the part after the well-known path. */
export function resourceOf(host: string | null, suffix: string): string {
  if (!onMcpHost(host)) return `${appOrigin()}/api/mcp`;
  return suffix === "mcp" ? `${mcpOrigin()}/mcp` : mcpOrigin()!;
}
