import { createHash } from "node:crypto";
import type { MusicChoice } from "./choice";

/** Everything that changes the mixed file, and nothing else: a reschedule reuses a mix, an edit makes a new one. */
export function mixFingerprint(videoAssetId: string, c: MusicChoice): string {
  const key = [videoAssetId, c.catalog, c.trackId, c.startMs, c.musicVolume, c.videoVolume].join("|");
  return createHash("sha256").update(key).digest("hex").slice(0, 32);
}
