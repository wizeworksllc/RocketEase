/* The signed query Better Auth hands our sign-in and consent pages. Pure. */
type SearchParams = Record<string, string | string[] | undefined>;

/** Better Auth's own parameters; the rest is the app's original request. */
const SIGNING = ["sig", "exp", "ba_iat", "ba_pl", "ba_param"];

export function toQuery(sp: SearchParams): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) for (const one of v === undefined ? [] : [v].flat()) q.append(k, one);
  return q.toString();
}

/**
 * Where to go after sign-in to carry on an app's request, or null when the page
 * was not opened by one. Demands to sign in again are dropped: the person just did.
 */
export function resumeAuthorize(sp: SearchParams): string | null {
  if (!sp.sig || !sp.client_id) return null;
  const q = new URLSearchParams(toQuery(sp));
  for (const k of [...SIGNING, "max_age"]) q.delete(k);
  const prompt = (q.get("prompt") ?? "").split(" ").filter((p) => p && p !== "login" && p !== "select_account");
  if (prompt.length) q.set("prompt", prompt.join(" "));
  else q.delete("prompt");
  return `/api/auth/oauth2/authorize?${q.toString()}`;
}

/** Who asks, and the host the browser goes back to. */
export function requestOf(query: string): { clientId: string; returnHost: string } {
  const q = new URLSearchParams(query);
  const uri = q.get("redirect_uri") ?? "";
  return { clientId: q.get("client_id") ?? "", returnHost: URL.canParse(uri) ? new URL(uri).host || new URL(uri).protocol : "" };
}
