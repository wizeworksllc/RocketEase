/*
 * The release this pod serves, for the "new version" card. Public on purpose:
 * it is the same sha the browser already has in its bundle. Never cached, or a
 * tab would keep reading the release it already runs.
 */
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ release: process.env.NEXT_PUBLIC_RELEASE || null }, { headers: { "Cache-Control": "no-store" } });
}
