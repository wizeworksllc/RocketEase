/** A file name a person can read: the post's title and the shape, never internal keys. */
import { CANVAS_SPECS, type Placement } from "./canvas/specs";

export const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-").slice(0, 48).replace(/-+$/, "");

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const ratio = (w: number, h: number) => `${w / gcd(w, h)}x${h / gcd(w, h)}`;

export function renderFileName(title: string | null | undefined, placement: Placement, variantId: string, extension: string): string {
  const name = slug(title ?? "") || "made";
  const spec = CANVAS_SPECS[placement];
  const shape = spec ? ratio(spec.width, spec.height) : slug(placement);
  const variant = variantId === "base" ? "" : `-${slug(variantId)}`;
  return `${name}-${shape}${variant}${extension}`;
}
