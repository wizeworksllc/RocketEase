/*
 * Provider registry + credential access for the platform.
 * Adapters are configured from env. Business Profile needs project approval
 * separately from the OAuth credentials it can share with YouTube and GA4.
 */
import { eq } from "drizzle-orm";
import { createProviderRegistry, ProviderError, type ChannelDescriptor, type Credential, type ProviderAdapter, type ProviderKey } from "@rocketease/providers";
import { db } from "@/db";
import { channel, providerConnection, type Channel, type ProviderConnection } from "@/db/schema/connections";
import { appUrl } from "./app-url";
import { decryptJson, encryptJson } from "./crypto";
import { log } from "./log";
import { notifyChannelHealth } from "./notifications/health";

// Trimmed: a pasted secret with a stray space is refused by the network as a bad client (TikTok, 2026-11-28).
const env = (name: string) => (process.env[name] ?? "").trim();
const oauthApp = (id: string, secret: string, extra?: Record<string, string>) =>
  env(id) ? { clientId: env(id), clientSecret: env(secret), ...(extra ? { extra } : {}) } : undefined;

const g = globalThis as unknown as { __misProviders?: Map<ProviderKey, ProviderAdapter> };

export function providers(): Map<ProviderKey, ProviderAdapter> {
  if (!g.__misProviders) {
    g.__misProviders = createProviderRegistry({
      enableMock: process.env.PROVIDERS_ENABLE_MOCK === "1",
      meta: oauthApp("META_APP_ID", "META_APP_SECRET", { webhookVerifyToken: env("META_WEBHOOK_VERIFY_TOKEN"), approvedScopes: env("META_APPROVED_SCOPES") }),
      linkedin: oauthApp("LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET"),
      // TIKTOK_APP_AUDITED=1 once TikTok approves the app; until then every post is SELF_ONLY.
      // The TikTok Business app (Accounts API) adds comments and daily insights; off until both are set.
      tiktok: oauthApp("TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET", {
        audited: env("TIKTOK_APP_AUDITED"),
        businessAppId: env("TIKTOK_BUSINESS_APP_ID"),
        businessSecret: env("TIKTOK_BUSINESS_SECRET"),
        // TikTok requires the trailing "/" (accounts-api-authorization/v1.3).
        businessRedirectUri: `${appUrl()}/api/connect/tiktok-business/callback/`,
      }),
      youtube: oauthApp("YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET"),
      pinterest: oauthApp("PINTEREST_APP_ID", "PINTEREST_APP_SECRET"),
      x: oauthApp("X_CLIENT_ID", "X_CLIENT_SECRET"),
      google_business: process.env.PROVIDERS_ENABLE_GOOGLE_BUSINESS === "1" && env("GOOGLE_BUSINESS_CLIENT_SECRET")
        ? oauthApp("GOOGLE_BUSINESS_CLIENT_ID", "GOOGLE_BUSINESS_CLIENT_SECRET")
        : undefined,
      threads: oauthApp("THREADS_APP_ID", "THREADS_APP_SECRET", { approvedScopes: env("THREADS_APPROVED_SCOPES") }),
      // App passwords, not OAuth: nothing to configure but the switch (and, optionally, a self-hosted PDS).
      bluesky: process.env.PROVIDERS_ENABLE_BLUESKY === "1" ? { clientId: "bluesky", clientSecret: "", extra: { service: process.env.BLUESKY_SERVICE ?? "https://bsky.social" } } : undefined,
    });
  }
  return g.__misProviders;
}

// Keep existing grants, webhook verification and data deletion available during review.
export function canConnect(key: string) {
  const adapter = providers().get(key as ProviderKey);
  return Boolean(adapter && ((key !== "meta" && key !== "threads") || adapter.defaultScopes.length));
}

export const connectableProviders = () => [...providers().values()].filter(p => canConnect(p.key));

export function getAdapter(key: string): ProviderAdapter {
  const a = providers().get(key as ProviderKey);
  if (!a) throw new ProviderError(`Provider "${key}" is not enabled in this deployment.`, { category: "permission" });
  return a;
}

export const isProviderKey = (k: string): k is ProviderKey => providers().has(k as ProviderKey);

// Keep historical records intact. Stale selections must not offer a disabled integration.
export const providerVisible = ({ provider }: { provider: string }) => provider !== "google_business" || isProviderKey(provider);

/** Credentials are bound to the connection id (AAD) so an envelope can't be moved between rows. */
export const sealCredential = (connectionId: string, cred: Credential) => encryptJson(cred, `conn:${connectionId}`);
export const openCredential = (conn: ProviderConnection) => decryptJson<Credential>(conn.secret, `conn:${conn.id}`);

/**
 * Load a usable credential, refreshing when within 24h of expiry. Persists the
 * refreshed token. Marks the connection expired/revoked on permission errors.
 */
export async function loadCredential(conn: ProviderConnection): Promise<Credential> {
  let cred = openCredential(conn);
  const adapter = getAdapter(conn.provider);
  const soon = Date.now() + 24 * 3_600_000;
  if (cred.expiresAt && new Date(cred.expiresAt).getTime() < soon) {
    try {
      cred = await adapter.refresh(cred);
      await db
        .update(providerConnection)
        .set({ secret: sealCredential(conn.id, cred), expiresAt: cred.expiresAt ? new Date(cred.expiresAt) : null, lastRefreshedAt: new Date(), status: "active", lastError: null, updatedAt: new Date() })
        .where(eq(providerConnection.id, conn.id));
    } catch (err) {
      if (err instanceof ProviderError && err.category === "permission") {
        const affected = await db.select({ name: channel.name, network: channel.network, handle: channel.handle, workspaceId: channel.workspaceId, organizationId: channel.organizationId, status: channel.status }).from(channel).where(eq(channel.connectionId, conn.id));
        await db.update(providerConnection).set({ status: "expired", lastError: err.message, updatedAt: new Date() }).where(eq(providerConnection.id, conn.id));
        await db.update(channel).set({ status: "action_required", health: { tokenOk: false, permissionsOk: false, message: err.message, lastCheckedAt: new Date().toISOString() } }).where(eq(channel.connectionId, conn.id));
        for (const c of affected) await notifyChannelHealth(c, c.status, "action_required", err.message).catch((e) => log.warn("health notice failed", { connectionId: conn.id, err: e }));
      }
      log.warn("credential refresh failed", { connectionId: conn.id, provider: conn.provider, err });
      throw err;
    }
  }
  return cred;
}

/** Rebuild the adapter-facing ChannelDescriptor from a DB row (with its own token if any). */
export function toDescriptor(ch: Channel): ChannelDescriptor {
  return {
    remoteId: ch.remoteId,
    kind: ch.kind,
    network: ch.network,
    name: ch.name,
    handle: ch.handle ?? undefined,
    avatarUrl: ch.avatarUrl ?? undefined,
    channelToken: ch.channelSecret ? decryptJson<{ token: string }>(ch.channelSecret, `chan:${ch.id}`).token : undefined,
    capabilities: ch.capabilities,
  };
}

export const sealChannelToken = (channelId: string, token: string) => encryptJson({ token }, `chan:${channelId}`);
