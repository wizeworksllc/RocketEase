/*
 * Shared between the worker that writes a scan result and the UI that reports
 * it, so "we did not actually scan this" is one string in one place.
 */

/** Recorded on an asset marked `clean` that nothing actually inspected. */
export const NOT_SCANNED_NOTE = "not scanned: no scanner is configured";

/** True when the asset was passed without being looked at. */
export const wasNotScanned = (scanNote: string | null | undefined) => scanNote === NOT_SCANNED_NOTE;

const SCAN_WORDS: Record<string, string> = { pending: "Checking", clean: "Clean", infected: "Blocked: a virus was found", error: "The check failed" };

/** One plain line for the Scan row. A file nothing looked at never says "Clean". */
export function scanLabel(status: string, scanNote: string | null | undefined): string {
  if (wasNotScanned(scanNote)) return "Not checked: no virus scanner is set up";
  const word = SCAN_WORDS[status] ?? status;
  return scanNote && status !== "clean" ? `${word} (${scanNote})` : word;
}
