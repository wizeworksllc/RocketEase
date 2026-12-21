import { issuer, OAUTH_SCOPES, resourceOf } from "@/lib/oauth/constants";
import { metadataJson, notFound, preflight } from "@/lib/oauth/http";

export const dynamic = "force-dynamic";

const KNOWN = new Set(["", "mcp", "api/mcp"]);

/** RFC 9728: where an AI app that got a 401 learns who signs people in. */
export async function GET(req: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const suffix = ((await params).path ?? []).join("/");
  if (!KNOWN.has(suffix)) return notFound();
  return metadataJson({
    resource: resourceOf(req.headers.get("host"), suffix),
    authorization_servers: [issuer()],
    scopes_supported: OAUTH_SCOPES,
    bearer_methods_supported: ["header"],
    resource_name: "RocketEase",
  });
}

export const OPTIONS = () => preflight("GET, OPTIONS");
