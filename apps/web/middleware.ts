import { NextResponse, type NextRequest } from "next/server";
import { contentSecurityPolicy, newNonce, SECURITY_HEADERS } from "@rocketease/ui/security";

/** Security headers on every page; the CSP's nonce is this request's own. */
export function middleware(req: NextRequest) {
  const nonce = newNonce();
  const csp = contentSecurityPolicy({ nonce, dev: process.env.NODE_ENV === "development" });
  const requestHeaders = new Headers(req.headers);
  // Next.js reads the nonce from the request's CSP and stamps it on its own scripts.
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("Content-Security-Policy", csp);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.headers.set(k, v);
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt|xml)$).*)"],
};
