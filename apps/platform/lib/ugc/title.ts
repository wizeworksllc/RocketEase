/*
 * A talking video's title. It follows the script until a person types one,
 * like a post title, and it is never "Untitled".
 */
import { deriveTitle, isFallbackTitle } from "@/lib/content-title";
import type { UgcLine } from "@/db/schema/ugc";

const OLD_DEFAULTS = new Set(["Untitled UGC video", "New video"]);

/** What the title is made from: the first line said, else the brief. */
export const titleSource = (lines: readonly Pick<UgcLine, "text">[], brief: { product?: string } | null | undefined) =>
  lines.find((l) => l.text.trim())?.text ?? brief?.product ?? "";

/** The title to store. A title we made keeps following the script; a typed one is kept. */
export function videoTitle(sent: string, storedSource: string, source: string, timeZone?: string): string {
  const auto = OLD_DEFAULTS.has(sent) || isFallbackTitle(sent) || sent === deriveTitle(storedSource, { kind: "Video" });
  return auto ? deriveTitle(source, { kind: "Video", timeZone }) : sent;
}
