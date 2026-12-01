/*
 * What raising the monthly AI limit means for this organization: free (no
 * Stripe here), billed per credit (a live plan), or a plan first. The price is
 * Stripe's own; the repo never states an amount of money.
 */
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { member } from "@/db/schema/auth";
import { log } from "@/lib/log";
import { overagePriceId } from "./plans";
import type { CreditPrice } from "./credit-offer-view";
import { billingConfigured, stripe } from "./stripe";

export { creditModeFor, maxOverCost, money, type CreditMode, type CreditPrice } from "./credit-offer-view";

let cache: { at: number; price: CreditPrice | null } | null = null;
const TTL_MS = 10 * 60_000;

/** The metered overage price, per credit. A tiered or missing price reads as unknown, never as a guess. */
export async function overagePrice(now = Date.now()): Promise<CreditPrice | null> {
  const id = overagePriceId();
  if (!billingConfigured() || !id) return null;
  if (cache && now - cache.at < TTL_MS) return cache.price;
  try {
    const p = await stripe().prices.retrieve(id);
    const minor = p.unit_amount_decimal ? Number(p.unit_amount_decimal) : null;
    const price = minor !== null && Number.isFinite(minor) ? { perCredit: minor / 100, currency: p.currency } : null;
    cache = { at: now, price };
    return price;
  } catch (err) {
    log.warn("overage price unavailable", { err });
    return null;
  }
}

/** Raising the limit spends the organization's money, so it is the billing owners' call. */
export async function canRaiseLimit(organizationId: string, userId: string): Promise<boolean> {
  const [row] = await db.select({ role: member.role }).from(member).where(and(eq(member.organizationId, organizationId), eq(member.userId, userId)));
  return ["owner", "admin"].includes(row?.role ?? "");
}
