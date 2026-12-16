/*
 * The TikTok Business sign-in (Accounts API, TikTok API for Business). It is a second app next to
 * Login Kit and adds comments and daily insights to a TikTok account that is already connected.
 *   Authorization:  business-api.tiktok.com/portal/docs/accounts-api-authorization/v1.3
 *   Authentication: business-api.tiktok.com/portal/docs/accounts-api-authentication/v1.3
 * The access token lasts one day and the refresh token one year. The redirect URL must end with "/".
 */
import type { LinkedGrant, LinkedSignIn, ProviderConfig } from "../types";
import { ProviderError } from "../types";
import { httpJson } from "../http";
import { BUSINESS, BUSINESS_SCOPES, biz, mapBusinessError, type BizBody } from "./client";

type TokenData = { access_token?: string; refresh_token?: string; expires_in?: number; refresh_token_expires_in?: number; open_id?: string; scope?: string };
type BusinessApp = { appId: string; secret: string; redirectUri: string };

/** The "TikTok account holder authorization URL" (accounts-api-authorization/v1.3). */
const AUTHORIZE = "https://www.tiktok.com/v2/auth/authorize/";
/** username/display_name for matching the account, plus what comments and insights need. */
const SIGN_IN_SCOPES = ["user.info.basic", "user.info.username", ...Object.values(BUSINESS_SCOPES).flat()];

/** Renew this long before expiry, so a job never starts with a token about to die. */
const RENEW_BEFORE_MS = 60 * 60_000;
const at = (s?: number) => (s ? new Date(Date.now() + s * 1000).toISOString() : undefined);

/** The Business app from ProviderConfig.extra; undefined until all three values are set. */
export function businessApp(cfg: ProviderConfig): BusinessApp | undefined {
  const e = cfg.extra ?? {};
  const app = { appId: e.businessAppId ?? "", secret: e.businessSecret ?? "", redirectUri: e.businessRedirectUri ?? "" };
  return app.appId && app.secret && app.redirectUri ? app : undefined;
}

/** POST to a /tt_user/oauth2/ endpoint: JSON body, no Access-Token header. */
async function oauth(path: string, body: Record<string, string>): Promise<TokenData> {
  const res = await httpJson<BizBody<TokenData>>(`${BUSINESS}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), timeoutMs: 30_000 });
  const data = res.body?.data;
  if (res.status < 400 && res.body?.code === 0 && data?.access_token) return data;
  if (res.status < 400 && res.body?.code === 0) throw new ProviderError("TikTok returned no access token.", { category: "unknown" });
  throw mapBusinessError(res.status, res.body, { headers: res.headers });
}

function toGrant(d: TokenData, prev?: LinkedGrant): LinkedGrant {
  const scopes = (d.scope ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const remoteId = d.open_id ?? prev?.remoteId;
  if (!remoteId) throw new ProviderError("TikTok returned no account id (open_id).", { category: "unknown" });
  return {
    accessToken: d.access_token!,
    refreshToken: d.refresh_token ?? prev?.refreshToken,
    expiresAt: at(d.expires_in),
    refreshExpiresAt: at(d.refresh_token_expires_in) ?? prev?.refreshExpiresAt,
    scopes: scopes.length ? scopes : (prev?.scopes ?? []),
    remoteId,
  };
}

export function createBusinessSignIn(cfg: ProviderConfig): LinkedSignIn | undefined {
  const app = businessApp(cfg);
  if (!app) return undefined;
  return {
    adds: ["Read the comments on your TikTok videos", "Reply to comments from the Inbox", "Daily views, likes, comments, shares and profile views"],
    /* Built here, not copied from the portal: the portal's copy carries whichever redirect URL it
       lists first, and the exchange must send the same one. */
    authorizationUrl(state) {
      const u = new URL(AUTHORIZE);
      u.searchParams.set("client_key", app.appId);
      u.searchParams.set("scope", SIGN_IN_SCOPES.join(","));
      u.searchParams.set("response_type", "code");
      u.searchParams.set("redirect_uri", app.redirectUri);
      u.searchParams.set("state", state);
      return u.toString();
    },
    async exchangeCode(code) {
      const d = await oauth("/tt_user/oauth2/token/", { client_id: app.appId, client_secret: app.secret, grant_type: "authorization_code", auth_code: code, redirect_uri: app.redirectUri });
      return toGrant(d);
    },
    /* username needs user.info.username; display_name needs only user.info.basic. */
    async identity(grant) {
      const fields = grant.scopes.includes("user.info.username") ? ["username", "display_name"] : ["display_name"];
      const p = await biz<{ username?: string; display_name?: string }>("/business/get/", grant.accessToken, { query: { business_id: grant.remoteId, fields: JSON.stringify(fields) } });
      return { username: p.username || undefined, displayName: p.display_name || undefined };
    },
  };
}

/**
 * Renew the grant near expiry. A refusal marks the grant broken (comments switch off with the
 * reason) and never fails the whole TikTok connection, so publishing keeps working.
 */
export async function refreshLinked(cfg: ProviderConfig, grant: LinkedGrant | undefined): Promise<LinkedGrant | undefined> {
  const app = businessApp(cfg);
  if (!grant || grant.error || !app) return grant;
  if (grant.expiresAt && Date.parse(grant.expiresAt) > Date.now() + RENEW_BEFORE_MS) return grant;
  if (!grant.refreshToken) return { ...grant, error: "TikTok gave no refresh token." };
  try {
    return toGrant(await oauth("/tt_user/oauth2/refresh_token/", { client_id: app.appId, client_secret: app.secret, grant_type: "refresh_token", refresh_token: grant.refreshToken }), grant);
  } catch (err) {
    if (err instanceof ProviderError && (err.category === "permission" || err.category === "validation")) return { ...grant, error: err.message };
    return grant; // temporary: try again on the next load
  }
}

export async function revokeLinked(cfg: ProviderConfig, grant: LinkedGrant | undefined): Promise<void> {
  const app = businessApp(cfg);
  if (!grant || !app) return;
  const body = JSON.stringify({ client_id: app.appId, client_secret: app.secret, access_token: grant.accessToken });
  await httpJson(`${BUSINESS}/tt_user/oauth2/revoke/`, { method: "POST", headers: { "Content-Type": "application/json" }, body, timeoutMs: 30_000 }).catch(() => undefined);
}
