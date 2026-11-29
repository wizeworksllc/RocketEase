/*
 * Media links on our OWN domain (/m/:token) for networks that only pull from a
 * verified domain (TikTok PULL_FROM_URL). A storage URL lives on
 * *.blob.core.windows.net, which we can never verify.
 *
 * The token carries the object key and an expiry, HMAC-signed with
 * BETTER_AUTH_SECRET. Worker-safe: node crypto only.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { appUrl } from "../app-url";

/** TikTok's download times out an hour after it starts, so the link outlives that. */
export const OWNED_URL_TTL_SECONDS = 3 * 3600;

type Claims = { k: string; e: number };

function sign(body: string): string {
  const s = process.env.BETTER_AUTH_SECRET;
  if (!s) throw new Error("BETTER_AUTH_SECRET is not set");
  return createHmac("sha256", s).update(`media-pull:${body}`).digest("base64url");
}

export function mintMediaToken(key: string, ttlSeconds = OWNED_URL_TTL_SECONDS, now = Date.now()): string {
  const body = Buffer.from(JSON.stringify({ k: key, e: Math.floor(now / 1000) + ttlSeconds } satisfies Claims)).toString("base64url");
  return `${body}.${sign(body)}`;
}

/** The storage key, or null for a forged, malformed or expired token. */
export function readMediaToken(token: string, now = Date.now()): string | null {
  const [body, sig, extra] = token.split(".");
  if (!body || !sig || extra !== undefined || token.length > 2048) return null;
  const want = sign(body);
  if (sig.length !== want.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  try {
    const c = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Claims;
    if (typeof c.k !== "string" || typeof c.e !== "number" || c.e * 1000 <= now) return null;
    return c.k;
  } catch {
    return null;
  }
}

export const ownedMediaUrl = (key: string) => `${appUrl()}/m/${mintMediaToken(key)}`;
