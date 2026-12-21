/** Metadata is public, so browser-based apps read it too; an hour in caches. */
const OPEN = { "access-control-allow-origin": "*", "cache-control": "public, max-age=3600" };

export const metadataJson = (body: unknown) => Response.json(body, { headers: OPEN });
export const notFound = () => Response.json({ error: "not_found" }, { status: 404 });

/** The answer to a browser's CORS preflight on a route that takes no cookie. */
export const preflight = (methods: string) =>
  new Response(null, { status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-methods": methods, "access-control-allow-headers": "authorization, content-type, accept, mcp-protocol-version, mcp-session-id, last-event-id", "access-control-max-age": "86400" } });
