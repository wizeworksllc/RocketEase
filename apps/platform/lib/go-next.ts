import { safeNext } from "./safe-next";

type Router = { replace: (href: string) => void; refresh: () => void };

/** Leaves a sign-in page. An /api address answers with a redirect, so the browser must load it, not the router. */
export function goNext(router: Router, value: string | null) {
  const next = safeNext(value);
  if (next.startsWith("/api/")) return window.location.assign(next);
  router.replace(next);
  router.refresh();
}

/** Keeps `next` on a link between the sign-in pages. */
export const withNext = (href: string, value: string | null | undefined) => {
  const next = safeNext(value);
  return next === "/" ? href : `${href}?next=${encodeURIComponent(next)}`;
};
