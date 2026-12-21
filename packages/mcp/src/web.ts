import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { RkeClient } from "./client.js";
import { createServer } from "./server.js";

/**
 * One MCP request over the Web standard Request/Response (Next.js route handlers).
 * Stateless: a fresh server per request, bound to the caller's own key, so no
 * request can ever run with another caller's credentials.
 */
export async function handleMcpRequest(req: Request, client: RkeClient): Promise<Response> {
  const server = createServer(client);
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try {
    return await transport.handleRequest(req);
  } finally {
    await server.close();
  }
}
