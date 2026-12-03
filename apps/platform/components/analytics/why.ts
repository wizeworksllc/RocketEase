import { workspacePath } from "@/lib/nav";

export type Why = { label: string; cta?: string; href?: string };

/**
 * A card-sized summary of an unavailable reason. The full sentence (from
 * lib/tracking/availability.ts) stays one click away in the info panel.
 */
export function shortWhy(reason: string, workspaceId: string): Why {
  const tracking = workspacePath(workspaceId, "settings/tracking");
  if (/needs attention/.test(reason)) return { label: "Tracking source needs attention", cta: "Fix tracking", href: tracking };
  if (/tracking source|GA4 property/.test(reason)) return { label: "Needs a tracking source", cta: "Set up tracking", href: tracking };
  if (/ad account|Ads tab/.test(reason)) return { label: "Needs an ad account", cta: "Open campaigns", href: workspacePath(workspaceId, "campaigns") };
  if (/not reported any revenue/.test(reason)) return { label: "No revenue reported yet" };
  if (/revenue on a paid medium/.test(reason)) return { label: "No paid revenue this period" };
  return { label: "Not available" };
}
