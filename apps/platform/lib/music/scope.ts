/*
 * Who a downloaded song belongs to, and what one costs us.
 *
 * Decided 2026-12-02: one download serves every customer until Epidemic tells us
 * otherwise, because nothing it publishes says no. If it does, set
 * MUSIC_SHARED_DOWNLOADS=false: each organization then gets (and pays for) its own copy,
 * and nothing else changes.
 */

export const sharedDownloads = () => process.env.MUSIC_SHARED_DOWNLOADS?.trim().toLowerCase() !== "false";

/** The `music_track.scope` a file is stored under: "" when shared, else the paying organization. */
export function downloadScope(organizationId: string | null): string {
  return sharedDownloads() || !organizationId ? "" : organizationId;
}

/** What one song download costs us in dollars; null when nobody set it (unknown, never 0). */
export function downloadCostUsd(): number | null {
  const raw = process.env.MUSIC_DOWNLOAD_COST_USD?.trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
