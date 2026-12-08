import type { Capabilities, ProviderConfig } from "../types";
import { ProviderError } from "../types";
import { categoryFromStatus, form, httpJson } from "../http";
import { appSecretProof, GRAPH_HOST, GRAPH_VERSION, graphRead } from "./read";

export const API = `${GRAPH_HOST}/${GRAPH_VERSION}`;
export const now = () => new Date().toISOString();

export type GraphError = { error?: { message?: string; type?: string; code?: number; error_subcode?: number; fbtrace_id?: string } };

// 4/17/32/613: app, user, page and call-count limits; 80000–80014: Business Use Case limits.
const isRateLimitCode = (code: number | undefined) => code === 4 || code === 17 || code === 32 || code === 613 || (code !== undefined && code >= 80000 && code <= 80014);
// Meta's code for "Page Insights is temporarily rate limited" was never logged, so its words count too.
const saysRateLimited = (message: string | undefined) => /\brate[\s_-]?limit/i.test(message ?? "");

/** Map Graph error codes onto the shared taxonomy (integrations.md "Publishing and replies"). */
export function mapGraphError(status: number, body: GraphError, ambiguous = false): ProviderError {
  const e = body?.error;
  const code = e?.code;
  let category = categoryFromStatus(status);
  if (code === 190 || code === 102 || code === 10 || (code === 200 && status === 403)) category = "permission";
  if (code === 100 && status === 400) category = "validation";
  if (code === 1 || code === 2) category = "temporary";
  if (code === 368) category = "policy";
  if (isRateLimitCode(code) || (saysRateLimited(e?.message) && category !== "permission" && category !== "policy")) category = "rate_limit";
  const providerCode = code !== undefined ? `${code}${e?.error_subcode ? `/${e.error_subcode}` : ""}` : undefined;
  return new ProviderError(e?.message ?? `Meta API error (${status})`, { category, providerCode, ambiguous, retryAfterSeconds: category === "rate_limit" ? 300 : undefined });
}

type Init = { method?: "GET" | "POST" | "DELETE"; params?: Record<string, string | undefined> };

/** Graph call with appsecret_proof, never in a URL; mutating 5xx responses are flagged ambiguous. */
export async function graph<T>(path: string, cfg: ProviderConfig, token: string, init: Init = {}): Promise<T> {
  const method = init.method ?? "GET";
  const res =
    method === "GET"
      ? await graphRead<T & GraphError>(path, init.params ?? {}, token, cfg.clientSecret)
      : await httpJson<T & GraphError>(`${API}${path}`, {
          method,
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/x-www-form-urlencoded" },
          body: form({ ...(init.params ?? {}), appsecret_proof: appSecretProof(cfg.clientSecret, token) }),
          timeoutMs: 60_000,
        });
  if (res.status >= 400 || (res.body as GraphError)?.error) throw mapGraphError(res.status, res.body as GraphError, method !== "GET" && res.status >= 500);
  return res.body;
}

export const IG_CAPS = (): Capabilities => ({
  formats: ["image", "carousel", "video", "reel", "story"],
  scheduling: "internal",
  limits: { textMaxChars: 2200, imagesMax: 10, videoMaxSeconds: 900, hashtagsMax: 30, mentions: true, firstComment: true, links: "none", altText: true, imageMaxBytes: 8 * 1024 * 1024, videoMaxBytes: 1024 * 1024 * 1024 },
  inbox: { comments: true, mentions: true, messages: true, reviews: false, reply: true, hide: true },
  insights: { organic: true, audience: true },
  ads: { import: true, manage: false },
  ingestion: { webhooks: true, polling: true },
  disclosure: "api",
  // Reels containers take `thumb_offset` (ms). Feed images and Stories have no cover.
  cover: "offset",
  reasons: {
    links: "Instagram captions don't render clickable links.",
    disclosure: "Instagram media creation accepts is_ai_generated, so the network draws its own “AI info” label.",
    reviews: "Instagram has no reviews.",
    ads: "Boosting Instagram media needs an Instagram actor on the ad account; manage it from Meta Ads Manager for now.",
  },
  checkedAt: now(),
});

export const FB_CAPS = (): Capabilities => ({
  formats: ["text", "image", "carousel", "video", "reel"],
  scheduling: "native",
  limits: { textMaxChars: 63_206, imagesMax: 10, videoMaxSeconds: 14_400, mentions: true, firstComment: true, links: "inline", altText: true, videoMaxBytes: 10 * 1024 * 1024 * 1024 },
  // Page ratings/recommendations are not ingested yet; declaring false keeps the capability table honest.
  inbox: { comments: true, mentions: true, messages: true, reviews: false, reply: true, hide: true },
  insights: { organic: true, audience: true },
  ads: { import: true, manage: true },
  ingestion: { webhooks: true, polling: true },
  disclosure: "caption",
  cover: "none",
  reasons: {
    cover: "Facebook Page videos take a cover through Meta Business Suite; this adapter doesn't send one yet.",
    reviews: "Facebook Page recommendations aren't imported yet.",
    disclosure: "Facebook Page publishing exposes no AI-content parameter (is_ai_generated is Instagram-only), so the label goes in the post text.",
  },
  checkedAt: now(),
});
