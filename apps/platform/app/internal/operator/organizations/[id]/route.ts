import { asOperator, fail, json } from "@/lib/operator/http";
import { organizationDetail } from "@/lib/operator/organizations";

export const dynamic = "force-dynamic";

/** docs/operator-api.md — one organization: betas and this month's cost. */
export function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return asOperator(req, async () => {
    const { id } = await params;
    const org = await organizationDetail(id);
    return org ? json(org) : fail(404, "There is no organization with that id.");
  });
}
