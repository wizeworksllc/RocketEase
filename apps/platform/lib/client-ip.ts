// The visitor's address for rate limits, sessions and audit rows, read from ONE header.
// Production sets CLIENT_IP_HEADER=x-client-ip: Caddy writes it from its trusted Cloudflare
// ranges and replaces any client value. Unset, it is X-Forwarded-For's first entry (dev only).
export const CLIENT_IP_HEADER = (process.env.CLIENT_IP_HEADER?.trim() || "x-forwarded-for").toLowerCase();

type HeaderSource = { get(name: string): string | null };

export function clientIp(h: HeaderSource, header: string = CLIENT_IP_HEADER): string | null {
  return h.get(header)?.split(",")[0]?.trim() || null;
}
