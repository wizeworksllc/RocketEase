import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { contentSecurityPolicy, newNonce, SECURITY_HEADERS } from "@rocketease/ui/security";
import { storageOrigins } from "@/lib/storage/origins";

/*
 * Optimistic redirect only. The cookie check proves nothing about validity —
 * every server operation re-validates the session and tenant scope
 * (see lib/session.ts). This just keeps anonymous users off app routes.
 */
// "/r" is the public client-report surface: signed, expiring share tokens carry their own proof (lib/reports/access.ts).
// "/api/webhooks/stripe" is signed by Stripe (STRIPE_WEBHOOK_SECRET), never a session cookie.
// "/api/scim" carries its own per-organization bearer token (lib/scim/auth.ts), never a session cookie.
// "/internal/operator" is the WizeWorks console: a shared token, in-cluster only (docs/operator-api.md).
// "/api/v1" is the public API: a workspace-scoped bearer key, never a session cookie (lib/api/auth.ts).
// "/api/mcp" is the MCP server (mcp.rocketease.com): a connected app's token or an API key, checked in the route. "/.well-known/oauth-" is how apps find its sign-in.
// "/capabilities" is the public capability contract (app/(public)/capabilities): no tenant data, readable signed out.
// "/data-deletion" is the status page a provider hands the requester; the code in the URL is the only credential.
// "/l/" is the public link-in-bio page (M14.5): a live page is meant to be opened by anyone; an unknown or hidden one is a 404.
// "/m/" serves publish media from our own domain to a network that pulls it (TikTok); a signed, expiring token is the credential.
const PUBLIC = ["/login", "/signup", "/reset-password", "/api/auth", "/api/health", "/api/webhooks", "/api/connect/mock/authorize", "/invite", "/r/", "/l/", "/m/", "/api/scim", "/api/v1", "/api/mcp", "/.well-known/oauth-", "/capabilities", "/data-deletion", "/internal/operator"];

/* Provider-signed callbacks: verified by app-secret HMAC in the route, never by a cookie. */
const PROVIDER_CALLBACK = /^\/api\/connect\/[^/]+\/(deauthorize|data-deletion)$/;

/** The headers every answer carries; the CSP's nonce is this request's own. */
function secured(res: NextResponse, requestId: string, csp: string) {
  res.headers.set("x-request-id", requestId);
  res.headers.set("Content-Security-Policy", csp);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.headers.set(k, v);
  return res;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isPublic = PUBLIC.some((p) => pathname.startsWith(p)) || PROVIDER_CALLBACK.test(pathname);
  const hasSession = Boolean(getSessionCookie(req));

  // Correlation id for logs/audit (NFR-008). Honour an upstream one from the ingress.
  const requestId = req.headers.get("x-request-id") ?? crypto.randomUUID();
  const nonce = newNonce();
  const csp = contentSecurityPolicy({
    nonce,
    dev: process.env.NODE_ENV === "development",
    storage: storageOrigins(),
    googleSignIn: Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID),
  });
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-request-id", requestId);
  // Next.js reads the nonce from the request's CSP and stamps it on its own scripts.
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  if (!hasSession && !isPublic) {
    const url = new URL("/login", req.url);
    if (pathname !== "/") url.searchParams.set("next", pathname + req.nextUrl.search);
    return secured(NextResponse.redirect(url), requestId, csp);
  }
  // Signed-in users hitting /login or /signup are redirected by those pages
  // after a REAL session check — a stale cookie must not cause a loop here.
  return secured(NextResponse.next({ request: { headers: requestHeaders } }), requestId, csp);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\.(?:png|jpg|jpeg|svg|webp|ico|txt|md)$).*)"],
};
