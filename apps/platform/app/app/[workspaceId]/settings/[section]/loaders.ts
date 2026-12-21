import "server-only";
import { headers } from "next/headers";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { workspace, workspaceMembership } from "@/db/schema/app";
import { approvalPolicy } from "@/db/schema/approvals";
import { channel } from "@/db/schema/connections";
import { inboxSettings, savedReply } from "@/db/schema/engagement";
import { automationsData } from "@/lib/automations/queries";
import { ssoSectionData } from "@/lib/sso/queries";
import { apiKeysData } from "@/lib/api/queries";
import { auditLogData, parseAuditFilters } from "@/lib/audit/queries";
import { billingData } from "@/lib/billing/queries";
import { readGoals, readRecycling, readTracking } from "@/lib/actions/settings/catalog";
import { listHashtagSets } from "@/lib/actions/hashtag-sets";
import { aiAppsData } from "@/lib/oauth/connected";
import { recyclingData } from "@/lib/recycling/queries";
import { listGrants } from "@/lib/rights/queries";
import { grantRows } from "@/lib/rights/view";
import { conversionState } from "@/lib/tracking/conversions";
import { trackingKindEnabled } from "@/lib/tracking/sources";
import { trackingWebhookUrl } from "@/lib/tracking/oauth-state";
import { auth } from "@/lib/auth";
import { hasCapability, type WorkspaceContext } from "@/lib/session";
import { formatInZone } from "@/lib/time";
import type { SectionData } from "./load";

export type Query = Record<string, string | string[] | undefined>;
type Loader = (ctx: WorkspaceContext, sp: Query) => Promise<Partial<SectionData>>;

const usableChannels = (workspaceId: string) =>
  db.select({ id: channel.id, name: channel.name, network: channel.network }).from(channel).where(and(eq(channel.workspaceId, workspaceId), inArray(channel.status, ["healthy", "degraded", "syncing", "action_required"])));

async function workspaceSettings(workspaceId: string) {
  const [ws] = await db.select({ settings: workspace.settings }).from(workspace).where(eq(workspace.id, workspaceId));
  return ws?.settings ?? {};
}

/** Conversion sources as the settings list renders them (freshness in the workspace timezone). */
async function trackingSourceRows(workspaceId: string, tz: string): Promise<SectionData["sources"]> {
  const state = await conversionState(workspaceId, { includeAuthorization: true });
  return state.sources.map((s) => ({
    id: s.id,
    kind: s.kind,
    kindLabel: s.kindLabel,
    name: s.name,
    status: s.status,
    authorization: s.authorization ?? null,
    window: s.window,
    lastSyncLabel: s.lastSyncAt ? formatInZone(s.lastSyncAt, tz) : null,
    message: s.message,
    endpoint: s.kind === "webhook" ? trackingWebhookUrl(s.id) : null,
  }));
}

const audit: Loader = async (ctx, sp) => {
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  return { audit: await auditLogData(ctx.workspace.id, parseAuditFilters({ action: one("action"), actor: one("actor"), from: one("from"), to: one("to") }), one("cursor"), hasCapability(ctx.workspace, "reports.export")) };
};

const team: Loader = async (ctx) => {
  const rows = await db.select().from(approvalPolicy).where(eq(approvalPolicy.workspaceId, ctx.workspace.id)).orderBy(approvalPolicy.createdAt);
  const policies = rows.map((p) => ({ id: p.id, name: p.name, enabled: p.enabled, channelIds: p.rule.channelIds ?? [], authorRoles: p.rule.authorRoles ?? [], approverRoles: p.approverRoles, separationOfDuty: p.separationOfDuty, dueHours: p.dueHours }));
  return { policies, channels: await usableChannels(ctx.workspace.id) };
};

const rights: Loader = async (ctx) => {
  const [grants, channels] = await Promise.all([listGrants(ctx.workspace.id), usableChannels(ctx.workspace.id)]);
  return { channels, grants: grantRows(grants, channels, ctx.workspace.timezone) };
};

const security: Loader = async (ctx) => {
  const list = await auth.api.listSessions({ headers: await headers() });
  const sessions = list
    .map((s) => ({ token: s.token, createdAt: s.createdAt.toISOString(), updatedAt: s.updatedAt.toISOString(), ipAddress: s.ipAddress, userAgent: s.userAgent, current: s.token === ctx.session.session.token }))
    .sort((a, b) => Number(b.current) - Number(a.current) || b.updatedAt.localeCompare(a.updatedAt));
  return { sessions };
};

const inbox: Loader = async (ctx) => {
  const [s] = await db.select().from(inboxSettings).where(eq(inboxSettings.workspaceId, ctx.workspace.id));
  const replies = await db.select().from(savedReply).where(eq(savedReply.workspaceId, ctx.workspace.id)).orderBy(savedReply.title);
  return { inbox: { minutes: s?.firstResponseTargetMinutes ?? 60, replies: replies.map((r) => ({ id: r.id, title: r.title, body: r.body, shortcut: r.shortcut, updatedAt: formatInZone(r.updatedAt, ctx.workspace.timezone, { month: "short", day: "numeric" }) })) } };
};

const general: Loader = async (ctx) => {
  const settings = await workspaceSettings(ctx.workspace.id);
  return { tracking: readTracking(settings), goals: readGoals(settings) };
};

const tracking: Loader = async (ctx, sp) => ({
  ...(await general(ctx, sp)),
  sources: await trackingSourceRows(ctx.workspace.id, ctx.workspace.timezone),
  sourceKinds: { ga4: trackingKindEnabled("ga4"), shopify: trackingKindEnabled("shopify") },
});

const recycling: Loader = async (ctx) => {
  const settings = await workspaceSettings(ctx.workspace.id);
  return { recycling: await recyclingData(ctx.workspace.id, ctx.workspace.timezone, readRecycling(settings).autoSchedule) };
};

const billing: Loader = async (ctx) => ({
  billing: await billingData({ organizationId: ctx.workspace.organizationId, organizationName: ctx.workspace.organizationName, userId: ctx.session.user.id, timezone: ctx.workspace.timezone }),
});

const notifications: Loader = async (ctx) => {
  const [m] = await db.select({ prefs: workspaceMembership.notificationPreferences }).from(workspaceMembership).where(and(eq(workspaceMembership.workspaceId, ctx.workspace.id), eq(workspaceMembership.userId, ctx.session.user.id)));
  return { prefs: m?.prefs ?? {} };
};

/** One loader per Settings section; a section not listed here needs no data. */
export const LOADERS: Record<string, Loader | undefined> = {
  audit,
  team,
  rights,
  security,
  inbox,
  general,
  tracking,
  recycling,
  billing,
  notifications,
  automations: async (ctx) => ({ automations: await automationsData(ctx.workspace.id, ctx.workspace.timezone) }),
  hashtags: async (ctx) => ({ hashtagSets: await listHashtagSets(ctx.workspace.id), channels: await usableChannels(ctx.workspace.id) }),
  sso: async (ctx) => ({ sso: await ssoSectionData(ctx) }),
  api: async (ctx) => ({ apiKeys: await apiKeysData(ctx) }),
  "ai-apps": async (ctx) => ({ aiApps: await aiAppsData(ctx) }),
};
