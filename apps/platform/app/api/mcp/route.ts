import { RkeClient } from "@rocketease/mcp/client";
import { handleMcpRequest } from "@rocketease/mcp/web";
import { authenticateCaller } from "@/lib/api/caller";
import { ApiError, apiHandler } from "@/lib/api/errors";
import { bearerFrom } from "@/lib/api/keys";
import { MCP_SCOPE, resourceMetadataUrl } from "@/lib/oauth/constants";
import { preflight } from "@/lib/oauth/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The tools call /api/v1 on this same process, so every gate the API applies still applies. */
function loopbackApi(): string {
  return process.env.MCP_API_URL ?? `http://127.0.0.1:${process.env.PORT ?? 5001}/api/v1`;
}

/** The 401 that makes an AI app start its sign-in (RFC 9728). */
function challenge(req: Request, message: string): ApiError {
  const failed = req.headers.get("authorization") ? `error="invalid_token", ` : "";
  return new ApiError(401, "unauthorized", message, { "www-authenticate": `Bearer ${failed}resource_metadata="${resourceMetadataUrl(req.headers.get("host"))}", scope="${MCP_SCOPE}"` });
}

/**
 * The RocketEase MCP server (streamable HTTP, stateless), at mcp.rocketease.com in production.
 * The caller is checked here first, so a bad token fails at connect, not at the first tool.
 */
async function handle(req: Request): Promise<Response> {
  const res = await apiHandler(async () => {
    try {
      await authenticateCaller(req);
    } catch (e) {
      throw e instanceof ApiError && e.status === 401 ? challenge(req, e.message) : e;
    }
    const apiKey = bearerFrom(req.headers.get("authorization")) ?? "";
    return handleMcpRequest(req, new RkeClient({ baseUrl: loopbackApi(), apiKey }));
  });
  const headers = new Headers(res.headers);
  headers.set("access-control-allow-origin", "*");
  headers.set("access-control-expose-headers", "www-authenticate, mcp-session-id");
  return new Response(res.body, { status: res.status, headers });
}

export { handle as GET, handle as POST, handle as DELETE };
export const OPTIONS = () => preflight("GET, POST, DELETE, OPTIONS");
