import { RkeClient } from "@rocketease/mcp/client";
import { handleMcpRequest } from "@rocketease/mcp/web";
import { authenticateApi } from "@/lib/api/auth";
import { apiHandler } from "@/lib/api/errors";
import { bearerFrom } from "@/lib/api/keys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The tools call /api/v1 on this same process, so every gate the API applies still applies. */
function loopbackApi(): string {
  return process.env.MCP_API_URL ?? `http://127.0.0.1:${process.env.PORT ?? 5001}/api/v1`;
}

/**
 * POST /api/mcp — the hosted RocketEase MCP server (streamable HTTP, stateless).
 * The caller's own API key is checked here first, so a bad key fails at connect, not at the first tool.
 */
async function handle(req: Request): Promise<Response> {
  return apiHandler(async () => {
    await authenticateApi(req);
    const apiKey = bearerFrom(req.headers.get("authorization")) ?? "";
    return handleMcpRequest(req, new RkeClient({ baseUrl: loopbackApi(), apiKey }));
  });
}

export { handle as GET, handle as POST, handle as DELETE };
