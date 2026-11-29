/*
 * GET /m/:token — streams one stored object from our own domain (lib/media/owned-url.ts).
 * Always a 200/206 with the bytes, never a redirect: TikTok treats any 3xx as invalid.
 * Session-free; the signed, expiring token is the only credential.
 */
import { readMediaToken } from "@/lib/media/owned-url";
import { presignGet } from "@/lib/storage";

export const dynamic = "force-dynamic";

const PASS = ["content-type", "content-length", "content-range", "accept-ranges", "etag", "last-modified"];

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const key = readMediaToken((await params).token);
  if (!key) return new Response("Not found", { status: 404 });
  const range = req.headers.get("range");
  const upstream = await fetch(await presignGet(key, 3600), { headers: range ? { range } : {} });
  if (!upstream.ok || !upstream.body) return new Response("Not found", { status: 404 });
  const headers = new Headers({ "cache-control": "private, no-store" });
  for (const h of PASS) {
    const v = upstream.headers.get(h);
    if (v) headers.set(h, v);
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}
