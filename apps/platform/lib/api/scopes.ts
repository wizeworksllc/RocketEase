/*
 * Scopes a public API key can carry. Deliberately a subset of the capability
 * matrix: only capabilities /api/v1 actually uses are offered, and
 * `approvals.decide` is not among them — an agent may ask for approval, never
 * grant it.
 */
import type { Capability } from "@/lib/authz";

/** `plain` is what the consent page says; `desc` names the endpoint for people making a key. */
export const API_SCOPES: { scope: Capability; label: string; desc: string; plain: string; onByDefault: boolean }[] = [
  { scope: "content.create", label: "Create drafts", desc: "POST /drafts — write drafts. Nothing is published.", plain: "Nothing is published.", onByDefault: true },
  { scope: "content.edit", label: "Submit for approval", desc: "POST /drafts/{id}/submit — open an approval request a person decides.", plain: "A person decides.", onByDefault: true },
  { scope: "content.publish", label: "Schedule approved posts", desc: "Schedule a post that needs no approval. Subject to the same policies as the UI.", plain: "Only posts that need no approval. Same rules as the app.", onByDefault: false },
  { scope: "conversations.handle", label: "Read inbox and draft replies", desc: "GET /conversations and POST /conversations/{id}/reply-draft. Replies stay drafts until a person sends them.", plain: "Replies wait for a person to send them.", onByDefault: true },
  { scope: "analytics.view_scoped", label: "Read metrics", desc: "GET /metrics — values with definitions, caveats and availability reasons.", plain: "Reach, engagement and conversions, with their caveats.", onByDefault: true },
];

export const API_SCOPE_KEYS = API_SCOPES.map((s) => s.scope);
export const scopeLabel = (scope: string) => API_SCOPES.find((s) => s.scope === scope)?.label ?? scope;
