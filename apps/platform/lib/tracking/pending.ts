import type { TrackingSource } from "@/db/schema/tracking";

export const AUTHORIZATION_TTL_MS = 10 * 60_000;

/** Never pass the nonce or the full provider config to client components. */
export function pendingAuthorization(source: Pick<TrackingSource, "status" | "kind" | "config" | "updatedAt">, now = Date.now()) {
  if (source.status !== "connecting" || source.kind === "webhook") return null;
  const { oauthExpiresAt, propertyId, shopDomain } = source.config;
  // The callback clears its single-use state before finishing the token exchange.
  const deadline = oauthExpiresAt ? Date.parse(oauthExpiresAt) : source.updatedAt.getTime() + AUTHORIZATION_TTL_MS;
  const expiresAt = Number.isFinite(deadline) ? deadline : 0;
  return { expiresAt, expired: expiresAt <= now, value: (source.kind === "ga4" ? propertyId : shopDomain) ?? "" };
}
