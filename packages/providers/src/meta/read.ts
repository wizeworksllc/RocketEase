/*
 * A Graph read without a secret in its URL. The token goes in the Authorization
 * header; the read goes out as a one-item batch, so appsecret_proof travels in
 * the POST body — the form Meta's "Secure Requests" guide shows
 * (https://developers.facebook.com/docs/graph-api/guides/secure-requests).
 */
import { createHmac } from "node:crypto";
import { form, httpJson, type HttpResult } from "../http";
import { ProviderError } from "../errors";

export const GRAPH_HOST = "https://graph.facebook.com";
export const GRAPH_VERSION = "v21.0";

type BatchItem = { code: number; body?: string } | null;

export const appSecretProof = (appSecret: string, token: string) => createHmac("sha256", appSecret).update(token).digest("hex");

const parse = (text: string | undefined): unknown => {
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return text ?? null;
  }
};

// A read is never ambiguous, even though it travels as a POST.
const asRead = (err: unknown) => (err instanceof ProviderError ? new ProviderError(err.message, { category: err.category, cause: err.cause }) : err);

/** GET `path` (e.g. "/me") with `params`. Returns the inner answer, as a plain GET would. */
export async function graphRead<T>(path: string, params: Record<string, string | undefined>, token: string, appSecret?: string): Promise<HttpResult<T>> {
  const query = form(params);
  const batch = JSON.stringify([{ method: "GET", relative_url: `${GRAPH_VERSION}${path}${query ? `?${query}` : ""}` }]);
  const res = await httpJson<BatchItem[]>(GRAPH_HOST, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: form({ batch, include_headers: "false", appsecret_proof: appSecret ? appSecretProof(appSecret, token) : undefined }),
    timeoutMs: 20_000,
  }).catch((err) => Promise.reject(asRead(err)));
  // An error on the batch itself (bad token, rate limit) carries Graph's usual error body.
  if (res.status >= 400) return res as unknown as HttpResult<T>;
  if (!Array.isArray(res.body)) throw new ProviderError("Meta answered a read in an unexpected shape", { category: "temporary" });
  const item = res.body[0];
  if (!item) throw new ProviderError("Meta did not answer the read in time", { category: "temporary" });
  return { status: item.code, body: parse(item.body) as T, headers: res.headers };
}
