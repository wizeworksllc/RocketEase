/*
 * The pure half of raising the AI limit: which kind of raise this is, what the
 * month can cost, and how money reads. Safe in the browser.
 */
import type { EntitlementState } from "./entitlements";

export type CreditMode = "free" | "billed" | "needs_plan";
/** Price of one credit in the currency's major unit ("0.05" USD). */
export type CreditPrice = { perCredit: number; currency: string };

const STRIPE_STATES: readonly string[] = ["none", "active", "trialing", "past_due", "unpaid", "canceled", "incomplete", "incomplete_expired", "paused"];

/** A live plan bills the extra; Stripe with no live plan needs one first; anything else charges nothing. */
export function creditModeFor(state: EntitlementState, active: boolean): CreditMode {
  if (state === "unconfigured" || !STRIPE_STATES.includes(state)) return "free";
  return active ? "billed" : "needs_plan";
}

/** The most the month can cost above the included credits, or null when the price is unknown. */
export function maxOverCost(cap: number, included: number, price: CreditPrice | null): number | null {
  if (!price) return null;
  return Math.round(Math.max(0, cap - included) * price.perCredit * 100) / 100;
}

/** "$35.00", or the amount with its currency code when there is no symbol. */
export function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency.toUpperCase()}`;
  }
}
