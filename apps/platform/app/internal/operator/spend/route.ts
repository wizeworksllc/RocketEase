import { asOperator, fail, json } from "@/lib/operator/http";
import { spendReport } from "@/lib/operator/spend";
import { monthOf, monthRange } from "@/lib/operator/spend-rules";

export const dynamic = "force-dynamic";

/** docs/operator-api.md — our vendor cost for one month, across every organization. */
export function GET(req: Request) {
  return asOperator(req, async () => {
    const month = new URL(req.url).searchParams.get("month")?.trim() || monthOf(new Date());
    const range = monthRange(month);
    if (!range) return fail(400, "Send the month as YYYY-MM.");
    return json(await spendReport(month, range));
  });
}
