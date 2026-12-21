import { authenticateCaller } from "@/lib/api/caller";
import { apiHandler, apiJson } from "@/lib/api/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/v1/workspaces: every workspace this key or connected app may work in. */
export async function GET(req: Request) {
  return apiHandler(async () => {
    const caller = await authenticateCaller(req);
    return apiJson({ workspaces: caller.workspaces.map((w) => ({ id: w.id, name: w.name, timezone: w.timezone, role: w.role })), scopes: caller.scopes });
  });
}
