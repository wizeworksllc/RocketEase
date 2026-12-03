import { createHash } from "node:crypto";
import type { LibraryMusic } from "./choice";

/** What the mix is made FROM: the post's video, or its photos in order. */
export type MixSource = { videoAssetId: string } | { photoAssetIds: string[] };

export const sourceKey = (s: MixSource) => ("videoAssetId" in s ? s.videoAssetId : `photos:${s.photoAssetIds.join(",")}`);

/** Everything that changes the mixed file, and nothing else: a reschedule reuses a mix, an edit makes a new one. */
export function mixFingerprint(source: MixSource | string, c: LibraryMusic): string {
  const from = typeof source === "string" ? source : sourceKey(source);
  const key = [from, c.catalog, c.trackId, c.startMs, c.musicVolume, c.videoVolume].join("|");
  return createHash("sha256").update(key).digest("hex").slice(0, 32);
}
