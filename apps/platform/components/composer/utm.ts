const UTM_KEYS = ["source", "medium", "campaign"] as const;
export type Utm = { source: string; medium: string; campaign: string };

/**
 * Splits a saved link into its bare URL and the UTM values already on it.
 * A link that carries none falls back to the workspace's Settings → Tracking
 * defaults, which the composer then labels as coming from those defaults.
 */
export function splitLink(link: string | null, defaults: Utm): { base: string; utm: Utm; fromDefaults: boolean } {
  const fallback = { base: link ?? "", utm: { ...defaults }, fromDefaults: UTM_KEYS.some((k) => defaults[k]) };
  if (!link) return fallback;
  try {
    const u = new URL(link);
    const found = Object.fromEntries(UTM_KEYS.map((k) => [k, u.searchParams.get(`utm_${k}`) ?? ""])) as Utm;
    if (!UTM_KEYS.some((k) => found[k])) return fallback;
    for (const k of UTM_KEYS) u.searchParams.delete(`utm_${k}`);
    return { base: u.toString().replace(/\?$/, ""), utm: found, fromDefaults: false };
  } catch {
    return fallback;
  }
}

export function withUtm(link: string, utm: Utm) {
  if (!link) return "";
  try {
    const u = new URL(link);
    if (utm.source) u.searchParams.set("utm_source", utm.source);
    if (utm.medium) u.searchParams.set("utm_medium", utm.medium);
    if (utm.campaign) u.searchParams.set("utm_campaign", utm.campaign);
    return u.toString();
  } catch {
    return link;
  }
}
