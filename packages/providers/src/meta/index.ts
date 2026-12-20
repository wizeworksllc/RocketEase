/*
 * Meta adapter: Facebook Pages + Instagram Business via the Graph API (v21).
 * Confirm scopes/limits during Meta app review (integrations.md "Compliance").
 */
import type { AuthorizeParams, ChannelDescriptor, ChannelKind, Credential, HealthReport, ProviderAdapter, ProviderConfig, PublishRequest, ValidationIssue } from "../types";
import { applyDisclosure } from "../disclosure";
import { ProviderError } from "../types";
import { form, httpJson } from "../http";
import { probe } from "../health";
import { validateAgainstCapabilities } from "../validate";
import { API, FB_CAPS, IG_CAPS, graph, mapGraphError, type GraphError } from "./graph";
import { findPublication, publicationStatus, publishToInstagram, publishToPage } from "./publish";
import { fetchInbox, findReply, hideItem, reply } from "./inbox";
import { fetchInsights } from "./insights";
import { answerMetaHandshake, metaInboxItemsFromWebhook, parseMetaWebhook, verifyMetaWebhook } from "./webhooks";
import { parseMetaSignedRequest } from "./signed-request";
import { searchInstagramSounds } from "./audio";
import { subscribePageWebhooks } from "./subscribe";
import { fetchPaidInsights, fetchPaidObjects, findPromotion, listAdAccounts, promote, setPaidObjectStatus } from "./ads";

import { consentScope, metaScopes, metaSummary } from "./permissions";

type TokenRes = { access_token?: string; expires_in?: number } & GraphError;
type PageNode = { id: string; name: string; access_token: string; picture?: { data?: { url?: string } }; instagram_business_account?: { id: string; username?: string; profile_picture_url?: string; name?: string } };

/** The token endpoint takes its form as a POST body, so client_secret never sits in a URL. */
const tokenCall = (params: Record<string, string>) =>
  httpJson<TokenRes>(`${API}/oauth/access_token`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: form(params) });

async function exchangeLongLived(cfg: ProviderConfig, shortToken: string) {
  const r = await tokenCall({ grant_type: "fb_exchange_token", client_id: cfg.clientId, client_secret: cfg.clientSecret, fb_exchange_token: shortToken });
  if (r.status >= 400 || !r.body.access_token) throw mapGraphError(r.status, r.body);
  return { token: r.body.access_token, expiresAt: r.body.expires_in ? new Date(Date.now() + r.body.expires_in * 1000).toISOString() : undefined };
}

function pageToChannels(p: PageNode, scopes: string[]): ChannelDescriptor[] {
  const out: ChannelDescriptor[] = [{ remoteId: p.id, kind: "facebook_page", network: "facebook", name: p.name, avatarUrl: p.picture?.data?.url, channelToken: p.access_token, capabilities: FB_CAPS() }];
  const ig = p.instagram_business_account;
  if (ig && scopes.includes("instagram_basic")) out.push({ remoteId: ig.id, kind: "instagram_business", network: "instagram", name: ig.name ?? ig.username ?? "Instagram", handle: ig.username ? `@${ig.username}` : undefined, avatarUrl: ig.profile_picture_url, channelToken: p.access_token, capabilities: IG_CAPS() });
  for (const ch of out) {
    const ig = ch.network === "instagram";
    const caps = ch.capabilities;
    const has = (s: string) => scopes.includes(s);
    if (!has(ig ? "instagram_content_publish" : "pages_manage_posts")) caps.formats = [];
    caps.inbox.messages = has(ig ? "instagram_manage_messages" : "pages_messaging");
    caps.inbox.comments = has(ig ? "instagram_manage_comments" : "pages_read_user_content");
    caps.inbox.mentions = ig ? caps.inbox.comments : has("pages_read_engagement");
    caps.inbox.hide = caps.inbox.comments && has(ig ? "instagram_manage_comments" : "pages_manage_engagement");
    caps.inbox.reply = caps.inbox.hide || caps.inbox.messages;
    caps.insights.organic = caps.insights.audience = has(ig ? "instagram_manage_insights" : "read_insights");
    caps.ads.import = has("ads_read") || has("ads_management");
    caps.ads.manage = !ig && has("ads_management");
    caps.ingestion.webhooks = has("pages_manage_metadata");
  }
  return out;
}

export function createMetaProvider(cfg: ProviderConfig): ProviderAdapter {
  const scopes = metaScopes(cfg);
  const instagram = scopes.includes("instagram_basic");
  const provider: ProviderAdapter = {
    key: "meta",
    displayName: instagram ? "Meta (Facebook & Instagram)" : "Facebook Pages",
    networks: instagram ? ["facebook", "instagram"] : ["facebook"],
    accessSummary: metaSummary(scopes),
    defaultScopes: [...scopes],

    authorizationUrl({ state, redirectUri }: AuthorizeParams) {
      const u = new URL("https://www.facebook.com/v21.0/dialog/oauth");
      u.searchParams.set("client_id", cfg.clientId);
      u.searchParams.set("redirect_uri", redirectUri);
      u.searchParams.set("state", state);
      u.searchParams.set("response_type", "code");
      u.searchParams.set("scope", consentScope(scopes));
      return u.toString();
    },

    async exchangeCode(code, redirectUri): Promise<Credential> {
      const short = await tokenCall({ client_id: cfg.clientId, client_secret: cfg.clientSecret, redirect_uri: redirectUri, code });
      if (short.status >= 400 || !short.body.access_token) throw mapGraphError(short.status, short.body);
      const { token, expiresAt } = await exchangeLongLived(cfg, short.body.access_token);
      const me = await graph<{ id: string; name?: string }>("/me", cfg, token, { params: { fields: "id,name" } });
      const granted = await graph<{ data?: { permission: string; status: string }[] }>("/me/permissions", cfg, token);
      return { accessToken: token, expiresAt, scopes: (granted.data ?? []).filter((p) => p.status === "granted").map((p) => p.permission).filter(s => scopes.includes(s)), providerUserId: me.id, providerUserName: me.name };
    },

    async refresh(cred) {
      const { token, expiresAt } = await exchangeLongLived(cfg, cred.accessToken);
      return { ...cred, accessToken: token, expiresAt: expiresAt ?? cred.expiresAt };
    },

    async revoke(cred) {
      await graph("/me/permissions", cfg, cred.accessToken, { method: "DELETE" }).catch(() => undefined);
    },

    async listChannels(cred) {
      const pages = await graph<{ data?: PageNode[] }>("/me/accounts", cfg, cred.accessToken, { params: { fields: "id,name,access_token,picture{url}" + (cred.scopes.includes("instagram_basic") ? ",instagram_business_account{id,username,name,profile_picture_url}" : ""), limit: "100" } });
      return (pages.data ?? []).flatMap(p => pageToChannels(p, cred.scopes));
    },

    async describeChannel(cred, remoteId, kind: ChannelKind) {
      const c = (await provider.listChannels(cred)).find((x) => x.remoteId === remoteId && x.kind === kind);
      if (!c) throw new ProviderError("This account is no longer available to your Meta login.", { category: "deleted" });
      return c;
    },

    validate(channel, req): ValidationIssue[] {
      const issues = validateAgainstCapabilities(channel.capabilities, req);
      if (channel.kind === "instagram_business" && req.format === "text") issues.push({ severity: "error", code: "ig_media_required", message: "Instagram posts need an image or video.", field: "media" });
      const badRatio = (m: { width?: number; height?: number; mimeType: string }) => m.mimeType.startsWith("image/") && m.width && m.height && (m.width / m.height < 0.8 || m.width / m.height > 1.91);
      if (channel.kind === "instagram_business" && req.media.some(badRatio)) issues.push({ severity: "warning", code: "ig_aspect_ratio", message: "Instagram crops images outside 4:5 – 1.91:1.", field: "media" });
      return issues;
    },

    async publish(cred, channel, req: PublishRequest) {
      const errors = provider.validate(channel, req).filter((i) => i.severity === "error");
      if (errors.length) throw new ProviderError(errors[0].message, { category: "validation", providerCode: errors[0].code });
      const { request, emitted: disclosure } = applyDisclosure(channel, req);
      const result = channel.kind === "facebook_page" ? await publishToPage(cfg, cred, channel, request) : await publishToInstagram(cfg, cred, channel, request);
      return { ...result, disclosure };
    },

    findPublication: (cred, channel, key) => findPublication(cfg, cred, channel, key),
    searchSounds: async (cred, channel, q) => (channel.kind === "instagram_business" ? searchInstagramSounds(cfg, cred, channel, q.term) : []),
    publicationStatus: (cred, channel, remoteId) => publicationStatus(cfg, cred, channel, remoteId),

    fetchInbox: (cred, channel, opts) => fetchInbox(cfg, cred, channel, opts),
    reply: (cred, channel, req) => reply(cfg, cred, channel, req),
    findReply: (cred, channel, lookup) => findReply(cfg, cred, channel, lookup),
    hideItem: (cred, channel, req) => hideItem(cfg, cred, channel, req),
    fetchInsights: (cred, channel, req) => fetchInsights(cfg, cred, channel, req),
    listAdAccounts: (cred) => cred.scopes.some(s => s === "ads_read" || s === "ads_management") ? listAdAccounts(cfg, cred) : Promise.resolve([]),
    fetchPaidObjects: (cred, account) => fetchPaidObjects(cfg, cred, account),
    fetchPaidInsights: (cred, account, req) => fetchPaidInsights(cfg, cred, account, req),
    promote: (cred, account, req) => promote(cfg, cred, account, req),
    findPromotion: (cred, account, key) => findPromotion(cfg, cred, account, key),
    setPaidObjectStatus: (cred, _account, remoteId, status) => setPaidObjectStatus(cfg, cred, remoteId, status),
    inboxItemsFromWebhook: metaInboxItemsFromWebhook,
    subscribeWebhooks: (cred, channel) => subscribePageWebhooks(cfg, cred, channel),
    verifyWebhook: (req) => verifyMetaWebhook(cfg, req),
    answerWebhookHandshake: (query) => answerMetaHandshake(cfg, query),
    parseWebhook: parseMetaWebhook,
    parseSignedRequest: (raw) => parseMetaSignedRequest(cfg, raw),

    /** Cheap probe: the channel node with its own token, plus granted vs required user permissions. */
    async healthCheck(cred, channel): Promise<HealthReport> {
      const required = channel.kind === "instagram_business" ? ["instagram_basic"] : ["pages_show_list"];
      const granted = await graph<{ data?: { permission: string; status: string }[] }>("/me/permissions", cfg, cred.accessToken).then((r) => (r.data ?? []).filter((p) => p.status === "granted").map((p) => p.permission)).catch(() => cred.scopes);
      return probe(required, granted, () => graph(`/${channel.remoteId}`, cfg, channel.channelToken ?? cred.accessToken, { params: { fields: "id" } }));
    },
  };
  return provider;
}
