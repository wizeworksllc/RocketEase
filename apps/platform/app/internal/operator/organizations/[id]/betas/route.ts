import { z } from "zod";
import { db } from "@/db";
import { asOperator, fail, json } from "@/lib/operator/http";
import { isKnownBeta, setBeta } from "@/lib/operator/betas";

export const dynamic = "force-dynamic";

const Body = z.object({
  feature: z.string(),
  enabled: z.boolean(),
  note: z.string().trim().max(500).nullish(),
  expiresAt: z.string().nullish(),
});

/** A date alone ends at the start of that UTC day; null or empty means no end. */
function parseEnd(raw: string | null | undefined): Date | null | "invalid" {
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? "invalid" : d;
}

/** docs/operator-api.md — turn one beta on or off, audited against the organization. */
export function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return asOperator(req, async (op) => {
    const { id } = await params;
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "Send feature, enabled, and optionally note and expiresAt.");
    const b = parsed.data;
    if (!isKnownBeta(b.feature)) return fail(400, `There is no beta called "${b.feature}".`);
    const expiresAt = parseEnd(b.expiresAt);
    if (expiresAt === "invalid") return fail(400, "That end date isn't a date.");
    if (b.enabled && expiresAt && expiresAt <= new Date()) return fail(400, "The end date must be in the future.");
    const org = await db.query.organization.findFirst({ where: (o, { eq }) => eq(o.id, id), columns: { id: true } });
    if (!org) return fail(404, "There is no organization with that id.");
    const beta = await setBeta({ organizationId: id, feature: b.feature, enabled: b.enabled, note: b.note || null, expiresAt }, op);
    return json({ beta });
  });
}
