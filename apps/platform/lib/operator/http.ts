import "server-only";
import { isSelfHosted } from "@/lib/deployment";
import { log } from "@/lib/log";
import { decideAccess, OPERATOR_EMAIL_HEADER, OPERATOR_ID_HEADER, TOKEN_HEADER, type Operator } from "./access";

const NO_STORE = { "Cache-Control": "no-store" };

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: NO_STORE });
export const fail = (status: number, error: string) => json({ error }, status);

/** Runs `handle` only for the console; every other caller gets the decision's status. */
export async function asOperator(req: Request, handle: (op: Operator) => Promise<Response>): Promise<Response> {
  const h = req.headers;
  const decision = decideAccess({
    selfHosted: isSelfHosted(),
    configuredToken: process.env.ROCKETEASE_OPERATOR_TOKEN,
    host: h.get("host"),
    token: h.get(TOKEN_HEADER),
    operatorId: h.get(OPERATOR_ID_HEADER),
    operatorEmail: h.get(OPERATOR_EMAIL_HEADER),
  });
  if (!decision.ok) return fail(decision.status, decision.error);
  try {
    return await handle(decision.operator);
  } catch (err) {
    log.error("operator api failed", { path: new URL(req.url).pathname, operatorId: decision.operator.id, err });
    return fail(500, "RocketEase could not answer. The error is in its logs.");
  }
}
