import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";
import { preflight } from "@/lib/oauth/http";

const handlers = toNextJsHandler(auth);
/** AI apps call these from their own servers or pages, with no cookie. */
const FROM_APPS = /\/api\/auth\/oauth2\/(token|register|revoke)$/;
const fromApps = (req: Request) => FROM_APPS.test(new URL(req.url).pathname);

export const GET = handlers.GET;

/** App calls never see our cookies, so any origin may make them; everything else keeps Better Auth's origin check. */
export async function POST(req: Request) {
  if (!fromApps(req)) return handlers.POST(req);
  const headers = new Headers(req.headers);
  for (const h of ["cookie", "origin", "referer"]) headers.delete(h);
  const res = await handlers.POST(new Request(req.url, { method: "POST", headers, body: await req.arrayBuffer() }));
  const open = new Headers(res.headers);
  open.set("access-control-allow-origin", "*");
  return new Response(res.body, { status: res.status, headers: open });
}

export const OPTIONS = (req: Request) => (fromApps(req) ? preflight("POST, OPTIONS") : new Response(null, { status: 405 }));
