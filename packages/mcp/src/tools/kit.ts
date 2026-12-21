import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { RkeApiError, type RkeClient } from "../client.js";

export type Register = (server: McpServer, client: RkeClient) => void;

/** Every tool but list_workspaces takes it: a signed-in app may cover several workspaces. */
export const workspaceArg = {
  workspace: z.string().max(200).optional().describe("Workspace id or name from list_workspaces. Needed only when this connection covers more than one."),
};

const text = (data: unknown) => ({ content: [{ type: "text" as const, text: typeof data === "string" ? data : JSON.stringify(data, null, 2) }] });

/** Errors come back as tool errors, not thrown: the model should read and react to them. */
export async function call(fn: () => Promise<unknown>) {
  try {
    return text(await fn());
  } catch (e) {
    const msg = e instanceof RkeApiError ? `${e.code}: ${e.message}` : e instanceof Error ? e.message : String(e);
    return { ...text(msg), isError: true };
  }
}

export const READ_ONLY = { readOnlyHint: true };
/** Makes something new in RocketEase, deletes nothing, reaches no network. */
export const DRAFTS = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
