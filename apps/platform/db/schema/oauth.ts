import { boolean, index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { oauthClient, user } from "./auth";
import { id, now } from "./app";

/**
 * What one person let one AI app do (docs/api.md). The grant is the permission;
 * the OAuth token only names it. Read again on every call, never widened by it:
 * the person's live role in each workspace still decides.
 */
export const oauthGrant = pgTable(
  "oauth_grant",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    clientId: text("client_id").notNull().references(() => oauthClient.clientId, { onDelete: "cascade" }),
    /** The browser session that chose it: how Better Auth finds the grant at consent. */
    sessionId: text("session_id").notNull(),
    /** Every workspace the person belongs to, also ones joined later. */
    allWorkspaces: boolean("all_workspaces").notNull().default(false),
    workspaceIds: jsonb("workspace_ids").$type<string[]>().notNull().default([]),
    /** Workspaces whose admin removed this app while `allWorkspaces` is on. */
    excludedWorkspaceIds: jsonb("excluded_workspace_ids").$type<string[]>().notNull().default([]),
    /** Capability keys from lib/api/scopes.ts. */
    scopes: jsonb("scopes").$type<string[]>().notNull().default([]),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: now("created_at"),
  },
  (t) => [index("oauth_grant_user_client_idx").on(t.userId, t.clientId), index("oauth_grant_session_idx").on(t.sessionId, t.createdAt), index("oauth_grant_client_idx").on(t.clientId)],
);

export type OAuthGrant = typeof oauthGrant.$inferSelect;
