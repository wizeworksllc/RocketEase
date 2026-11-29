/*
 * Security headers both apps send on every answer. Caddy sets the same
 * baseline at the edge; the app sends them too, so its own answer carries them.
 *
 * Scripts run only with this request's nonce ('strict-dynamic' lets a nonced
 * script load the chunks it needs). Styles allow 'unsafe-inline': React style
 * attributes and the report shell's <style> need it, and no style can run code.
 * Images allow any https: host, because channel avatars come from every
 * network's own CDN.
 */
export type CspInput = {
  nonce: string;
  dev: boolean;
  /** Origins the browser uploads to and plays media from (object storage). */
  storage?: string[];
  /** Google One Tap is on (NEXT_PUBLIC_GOOGLE_CLIENT_ID is set). */
  googleSignIn?: boolean;
};

/* https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid#content_security_policy */
const GSI = "https://accounts.google.com/gsi/";

export function contentSecurityPolicy({ nonce, dev, storage = [], googleSignIn = false }: CspInput): string {
  const gsi = (path = "") => (googleSignIn ? [GSI + path] : []);
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // React's development build evaluates code for its error overlay; production never does.
    "script-src": ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", ...gsi("client"), ...(dev ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", "'unsafe-inline'", ...gsi("style")],
    "img-src": ["'self'", "data:", "blob:", "https:", ...storage],
    "media-src": ["'self'", "blob:", ...storage],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", ...storage, ...gsi(), ...(dev ? ["ws:"] : [])],
    "worker-src": ["'self'", "blob:"],
    "frame-src": ["'self'", ...gsi()],
    "frame-ancestors": ["'self'"],
    "form-action": ["'self'"],
    "base-uri": ["'self'"],
    "object-src": ["'none'"],
  };
  // No upgrade-insecure-requests: HSTS already holds our hosts to https, and it would break local storage on http.
  return Object.entries(directives).map(([k, v]) => `${k} ${v.join(" ")}`).join("; ");
}

export const SECURITY_HEADERS: Record<string, string> = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

/** A fresh nonce: 16 random bytes, base64. Works in the edge runtime. */
export function newNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes));
}
