/*
 * Tool surface. Every description states the human gate plainly: this server
 * can draft, submit, and read — it cannot approve, spend, or send.
 */
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { RkeClient } from "./client.js";
import { inboxTools } from "./tools/inbox.js";
import { postTools } from "./tools/posts.js";
import { workspaceTools } from "./tools/workspace.js";

export function registerTools(server: McpServer, client: RkeClient) {
  for (const register of [...workspaceTools, ...postTools, ...inboxTools]) register(server, client);
}
