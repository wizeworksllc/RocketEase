import { z } from "zod";
import { call, DRAFTS, READ_ONLY, workspaceArg, type Register } from "./kit.js";

const listConversations: Register = (server, client) =>
  void server.registerTool(
    "list_conversations",
    {
      title: "List conversations",
      description: "Inbox threads — comments, mentions, messages and reviews — with status, priority and whether a first response is overdue.",
      inputSchema: {
        ...workspaceArg,
        status: z.enum(["open", "snoozed", "resolved", "all"]).optional(),
        tab: z.enum(["all", "unread", "mentions", "dms", "comments"]).optional(),
        channelId: z.string().optional(),
        q: z.string().optional().describe("Search preview text and contact names."),
        limit: z.number().int().min(1).max(100).optional(),
      },
      annotations: READ_ONLY,
    },
    async ({ workspace, ...query }) => call(() => client.request({ path: "/conversations", workspace, query })),
  );

const draftReply: Register = (server, client) =>
  void server.registerTool(
    "draft_reply",
    {
      title: "Draft a reply",
      description:
        "Writes a proposed reply into a conversation as a draft. It is not sent: it appears in the Inbox thread with a Send button, and a person presses it. Nothing is queued and no network is called.",
      inputSchema: {
        ...workspaceArg,
        conversationId: z.string(),
        text: z.string().min(1).max(5000),
        idempotencyKey: z.string().max(200).optional().describe("Reuse to retry safely: the same key returns the same draft."),
      },
      annotations: DRAFTS,
    },
    async ({ workspace, conversationId, text, idempotencyKey }) =>
      call(() => client.request({ method: "POST", path: `/conversations/${encodeURIComponent(conversationId)}/reply-draft`, workspace, body: { text }, idempotencyKey })),
  );

export const inboxTools: Register[] = [listConversations, draftReply];
