import { auth } from "@/lib/auth";
import { metadataJson, notFound, preflight } from "@/lib/oauth/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The plugin lists these, but introspection is closed (lib/oauth/plugin.ts) and /api/mcp takes Bearer tokens only. */
const NOT_OFFERED = /^(introspection|dpop)_/;

/** RFC 8414: the sign-in server's addresses. Its issuer has a path, so clients ask for `/api/auth` below this one. */
export async function GET(req: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const suffix = ((await params).path ?? []).join("/");
  if (suffix !== "" && suffix !== "api/auth") return notFound();
  const config = await auth.api.getOAuthServerConfig({ request: req, asResponse: false });
  return metadataJson(Object.fromEntries(Object.entries(config).filter(([k]) => !NOT_OFFERED.test(k))));
}

export const OPTIONS = () => preflight("GET, OPTIONS");
