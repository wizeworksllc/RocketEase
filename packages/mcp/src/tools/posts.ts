import { z } from "zod";
import { call, DRAFTS, READ_ONLY, workspaceArg, type Register } from "./kit.js";

const createDraft: Register = (server, client) =>
  void server.registerTool(
    "create_draft",
    {
      title: "Create draft",
      description:
        "Creates a draft post with one variant per channel. It creates a draft only — a person approves and publishes it. Returns the item plus per-channel validation problems, which you should fix before submitting. `scheduledAt` records the intended time; it does not schedule anything.",
      inputSchema: {
        ...workspaceArg,
        text: z.string().max(10_000).describe("The post copy, shared by every channel."),
        channelIds: z.array(z.string()).min(1).max(20).describe("Channel ids from list_channels, all from one workspace."),
        title: z.string().max(200).optional().describe("Internal title shown in the calendar."),
        link: z.string().url().optional(),
        scheduledAt: z.string().optional().describe("ISO 8601 time the author wants; applied when a person approves."),
        assetIds: z.array(z.string()).max(35).optional().describe("Ids of media already in the workspace library."),
        idempotencyKey: z.string().max(200).optional().describe("Reuse to retry safely: the same key returns the same draft."),
      },
      annotations: DRAFTS,
    },
    async ({ workspace, idempotencyKey, ...body }) => call(() => client.request({ method: "POST", path: "/drafts", workspace, body, idempotencyKey })),
  );

const submitForApproval: Register = (server, client) =>
  void server.registerTool(
    "submit_for_approval",
    {
      title: "Submit for approval",
      description:
        "Hands a draft to the people who decide. Where a policy applies (or the post is already in review) this opens an approval request and a person approves it; the requested time is applied on approval. Where no policy applies, a connection allowed to schedule sets the time directly, and the post publishes at that time.",
      inputSchema: {
        ...workspaceArg,
        itemId: z.string().describe("Item id from create_draft."),
        scheduledAt: z.string().optional().describe("ISO 8601 time to publish once approved."),
        assigneeUserId: z.string().optional().describe("Ask one person to review, rather than the policy's approvers."),
        note: z.string().max(1000).optional().describe("Context for the reviewer."),
      },
      // Scheduling can end in a live post, so the client may want to ask first.
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    async ({ workspace, itemId, ...body }) => call(() => client.request({ method: "POST", path: `/drafts/${encodeURIComponent(itemId)}/submit`, workspace, body })),
  );

const getItemStatus: Register = (server, client) =>
  void server.registerTool(
    "get_item_status",
    {
      title: "Get item status",
      description:
        "State of one post and its publish receipt per destination: what was validated, what was sent, what the network confirmed, and whether an ambiguous response was reconciled before any retry.",
      inputSchema: { ...workspaceArg, itemId: z.string() },
      annotations: READ_ONLY,
    },
    async ({ workspace, itemId }) => call(() => client.request({ path: `/items/${encodeURIComponent(itemId)}`, workspace })),
  );

export const postTools: Register[] = [createDraft, submitForApproval, getItemStatus];
