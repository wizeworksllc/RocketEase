import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { RkeClient } from "./client.js";
import { registerTools } from "./tools.js";

export const SERVER_INFO = { name: "rocketease", version: "0.1.0" };

const INSTRUCTIONS = `RocketEase is the publishing layer under you: it holds the connected accounts, the approval policy, the audit trail and the publish receipts.

You can draft posts, submit them for approval, read the inbox, draft replies and read metrics. You cannot approve a post, send a reply, or spend money — a person does that, in the app. Treat every "draft" as a proposal awaiting a human.

A connection can cover several workspaces, and each is a separate brand or client. Call list_workspaces first. If there is more than one, pass \`workspace\` to every tool, and never carry one client's content into another's workspace.

When a metric comes back with an \`unavailable\` reason, say what is missing. Never report an unavailable metric as zero.`;

export function createServer(client: RkeClient): McpServer {
  const server = new McpServer(SERVER_INFO, { instructions: INSTRUCTIONS });
  registerTools(server, client);
  return server;
}
