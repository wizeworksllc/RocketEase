import { asOperator, fail, json } from "@/lib/operator/http";
import { isKnownBeta } from "@/lib/operator/betas";
import { listOrganizations } from "@/lib/operator/organizations";

export const dynamic = "force-dynamic";

const int = (raw: string | null, fallback: number, max: number) => {
  const n = Number(raw ?? fallback);
  return Number.isInteger(n) && n >= 0 ? Math.min(n, max) : fallback;
};

/** docs/operator-api.md — the organization list. */
export function GET(req: Request) {
  return asOperator(req, async () => {
    const p = new URL(req.url).searchParams;
    const raw = p.get("beta")?.trim() || null;
    if (raw && !isKnownBeta(raw)) return fail(400, `There is no beta called "${raw}".`);
    const beta = raw && isKnownBeta(raw) ? raw : null;
    const q = p.get("q")?.trim() || null;
    return json(await listOrganizations({ q, beta, limit: int(p.get("limit"), 50, 200) || 50, offset: int(p.get("offset"), 0, 1_000_000) }));
  });
}
