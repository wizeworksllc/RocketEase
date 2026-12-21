import type { StoredPrefs } from "@/lib/notifications/catalog";
import "server-only";
import type { SessionRow } from "@/components/security-panel";
import type { PolicyView } from "@/components/approval-policies";
import type { GrantRow } from "@/components/settings/rights-grants";
import type { SavedReplyRow } from "@/components/settings/saved-replies";
import type { TrackingSourcesProps } from "@/components/settings/tracking-sources";
import { EMPTY_AUTOMATIONS, type AutomationsData } from "@/lib/automations/queries";
import { EMPTY_SSO, type SsoSectionData } from "@/lib/sso/queries";
import { EMPTY_API_KEYS, type ApiKeysData } from "@/lib/api/queries";
import { EMPTY_AUDIT, type AuditLogData } from "@/lib/audit/queries";
import { EMPTY_BILLING, type BillingData } from "@/lib/billing/queries";
import { readTracking, type GoalKey, type TrackingSettings } from "@/lib/actions/settings/catalog";
import type { HashtagSetRow } from "@/lib/actions/hashtag-sets";
import { EMPTY_AI_APPS, type AiAppsData } from "@/lib/oauth/connected";
import { EMPTY_RECYCLING, type RecyclingData } from "@/lib/recycling/queries";
import type { WorkspaceContext } from "@/lib/session";
import { LOADERS, type Query } from "./loaders";

export type SectionData = {
  policies: PolicyView[];
  channels: { id: string; name: string; network: string }[];
  sessions: SessionRow[];
  inbox: { minutes: number; replies: SavedReplyRow[] };
  tracking: TrackingSettings;
  sources: TrackingSourcesProps["sources"];
  sourceKinds: TrackingSourcesProps["enabled"];
  goals: GoalKey[];
  prefs: StoredPrefs;
  automations: AutomationsData;
  sso: SsoSectionData;
  apiKeys: ApiKeysData;
  aiApps: AiAppsData;
  grants: GrantRow[];
  hashtagSets: HashtagSetRow[];
  recycling: RecyclingData;
  billing: BillingData;
  audit: AuditLogData;
};

const EMPTY: SectionData = { policies: [], channels: [], sessions: [], inbox: { minutes: 60, replies: [] }, tracking: readTracking({}), sources: [], sourceKinds: { ga4: false, shopify: false }, goals: [], prefs: {}, automations: EMPTY_AUTOMATIONS, sso: EMPTY_SSO, apiKeys: EMPTY_API_KEYS, aiApps: EMPTY_AI_APPS, grants: [], hashtagSets: [], recycling: EMPTY_RECYCLING, billing: EMPTY_BILLING, audit: EMPTY_AUDIT };

/** Loads only what the requested section renders. */
export async function loadSection(section: string, ctx: WorkspaceContext, sp: Query = {}): Promise<SectionData> {
  return { ...EMPTY, ...(await LOADERS[section]?.(ctx, sp)) };
}
