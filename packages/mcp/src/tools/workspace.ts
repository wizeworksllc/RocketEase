import { z } from "zod";
import { call, READ_ONLY, workspaceArg, type Register } from "./kit.js";

const listWorkspaces: Register = (server, client) =>
  void server.registerTool(
    "list_workspaces",
    {
      title: "List workspaces",
      description: "The workspaces this connection may work in, with the person's role in each. When there is more than one, pass its id or name as `workspace` to the other tools.",
      inputSchema: {},
      annotations: READ_ONLY,
    },
    async () => call(() => client.request({ path: "/workspaces" })),
  );

const getCapabilities: Register = (server, client) =>
  void server.registerTool(
    "get_capabilities",
    {
      title: "Get capabilities",
      description:
        "What this connection may do in a workspace, and the gates that always apply: drafts are not published, approvals are decided by people, replies are sent by people. Call this first when unsure whether an action is permitted.",
      inputSchema: { ...workspaceArg },
      annotations: READ_ONLY,
    },
    async ({ workspace }) => call(() => client.request({ path: "/workspace", workspace })),
  );

const listChannels: Register = (server, client) =>
  void server.registerTool(
    "list_channels",
    {
      title: "List channels",
      description:
        "Connected accounts in this workspace with their live capabilities and health. Use the returned ids as channelIds when creating a draft; a capability marked unsupported carries the network's own reason.",
      inputSchema: { ...workspaceArg, includeDisconnected: z.boolean().optional().describe("Include revoked and disconnected channels.") },
      annotations: READ_ONLY,
    },
    async ({ workspace, includeDisconnected }) => call(() => client.request({ path: "/channels", workspace, query: { include: includeDisconnected ? "all" : undefined } })),
  );

const getMetrics: Register = (server, client) =>
  void server.registerTool(
    "get_metrics",
    {
      title: "Get metrics",
      description:
        "Metric values with their definition version, formula, caveats and dated definition changes. A metric that cannot be shown comes back with `unavailable` explaining why and a null value — never 0. Read the caveats before comparing anything across networks or dates.",
      inputSchema: {
        ...workspaceArg,
        metric: z.string().optional().describe("Comma-separated keys, e.g. reach,engagement,conversions. Defaults to the scorecard."),
        from: z.string().optional().describe("YYYY-MM-DD, workspace timezone."),
        to: z.string().optional().describe("YYYY-MM-DD, workspace timezone."),
        scope: z.enum(["all", "organic", "paid"]).optional(),
        channelId: z.string().optional(),
      },
      annotations: READ_ONLY,
    },
    async ({ workspace, ...query }) => call(() => client.request({ path: "/metrics", workspace, query })),
  );

export const workspaceTools: Register[] = [listWorkspaces, getCapabilities, listChannels, getMetrics];
