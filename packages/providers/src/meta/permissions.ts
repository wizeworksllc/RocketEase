import { ProviderError, type ProviderConfig } from "../types";

// Only exact deployment approvals can enable a scope. No wildcards or caller-supplied additions.
// public_profile is implicit in Facebook Login. Advertising has its own deferred review.
const page = ["pages_show_list", "pages_read_engagement", "pages_manage_posts", "pages_manage_metadata",
  "pages_read_user_content", "pages_manage_engagement", "pages_messaging", "business_management", "read_insights"];
const instagram = ["instagram_basic", "instagram_content_publish", "instagram_manage_comments", "instagram_manage_insights", "instagram_manage_messages"];

export function approved(cfg: ProviderConfig, supported: string[], base: string) {
  const names = new Set((cfg.extra?.approvedScopes ?? "").split(/[,\s]+/));
  return names.has(base) ? supported.filter(s => names.has(s)) : [];
}

export function metaScopes(cfg: ProviderConfig) {
  const scopes = approved(cfg, [...page, ...instagram], "pages_show_list");
  return scopes.filter(s => !instagram.includes(s) || scopes.includes("instagram_basic"));
}

export function consentScope(scopes: string[]) {
  if (!scopes.length) throw new ProviderError("Account connections are waiting for permission approval.", { category: "permission" });
  return scopes.join(",");
}

export function metaSummary(scopes: string[]) {
  const has = (scope: string) => scopes.includes(scope);
  if (!has("pages_show_list")) return [];
  return [
    has("instagram_basic") ? "See the Pages and Instagram business accounts you manage" : "See the Facebook Pages you manage",
    ...(has("pages_manage_posts") ? ["Publish on selected Pages"] : []),
    ...(has("instagram_content_publish") ? ["Publish Instagram posts, reels and stories"] : []),
    ...(has("pages_read_user_content") ? ["Read Page comments"] : []),
    ...(has("pages_manage_engagement") ? ["Respond to and moderate Page comments"] : []),
    ...(has("instagram_manage_comments") ? ["Read and manage Instagram comments"] : []),
    ...(has("pages_messaging") ? ["Read and reply to Messenger conversations"] : []),
    ...(has("instagram_manage_messages") ? ["Read and reply to Instagram direct messages"] : []),
    ...(has("read_insights") ? ["Read Page insights"] : []),
    ...(has("instagram_manage_insights") ? ["Read Instagram insights"] : []),
  ];
}
