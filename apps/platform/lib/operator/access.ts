/*
 * Who may call /internal/operator (docs/operator-api.md) — pure, so every rule
 * is testable without a server. The console signs operators in and checks their
 * capabilities; this side only proves the caller is the console.
 */
import { createHash, timingSafeEqual } from "node:crypto";

export const TOKEN_HEADER = "x-rocketease-operator-token";
export const OPERATOR_ID_HEADER = "x-rocketease-operator-id";
export const OPERATOR_EMAIL_HEADER = "x-rocketease-operator-email";

export type Operator = { id: string; email: string };

export type AccessInput = {
  selfHosted: boolean;
  configuredToken: string | undefined;
  host: string | null;
  token: string | null;
  operatorId: string | null;
  operatorEmail: string | null;
};

export type AccessDecision = { ok: true; operator: Operator } | { ok: false; status: 400 | 401 | 404; error: string };

const NOT_FOUND = { ok: false, status: 404, error: "Not found." } as const;

/** Only the cluster's own name for the service, or this machine. The public hostname never qualifies. */
export function isInternalHost(host: string | null): boolean {
  if (!host) return false;
  const name = host.replace(/:\d+$/, "").toLowerCase();
  return name === "localhost" || name === "127.0.0.1" || name === "[::1]" || name.endsWith(".svc.cluster.local");
}

/** Constant time on equal-length digests, so the comparison leaks neither content nor length. */
export function tokensMatch(given: string, expected: string): boolean {
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export function decideAccess(i: AccessInput): AccessDecision {
  const expected = i.configuredToken?.trim();
  // Unconfigured, self-hosted or public: the surface does not exist.
  if (i.selfHosted || !expected || !isInternalHost(i.host)) return NOT_FOUND;
  if (!i.token || !tokensMatch(i.token, expected)) return { ok: false, status: 401, error: "Wrong operator token." };
  const id = i.operatorId?.trim();
  const email = i.operatorEmail?.trim();
  if (!id || !email) return { ok: false, status: 400, error: "The operator's id and email are required." };
  return { ok: true, operator: { id, email } };
}
