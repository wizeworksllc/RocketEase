/*
 * One mix per (video, music choice). The fingerprint covers everything that
 * changes the output file, so a reschedule finds the finished mix and an edit
 * to the start or a volume makes a new one. No `server-only`: the worker uses it.
 */
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { musicMix, type MusicMix } from "@/db/schema/music";
import { emit } from "@/lib/jobs/outbox";
import type { LibraryMusic } from "./choice";
import { mixFingerprint, type MixSource } from "./fingerprint";

type Owner = { organizationId: string; workspaceId: string };

/** The mix row for this source and choice, queuing the render the first time it is asked for. */
export async function ensureMix(from: Owner, source: MixSource, choice: LibraryMusic): Promise<MusicMix> {
  // Callers pass whole rows (a content item); spreading one would copy its id onto the mix.
  const owner = { organizationId: from.organizationId, workspaceId: from.workspaceId };
  const fingerprint = mixFingerprint(source, choice);
  const media = "videoAssetId" in source ? { videoAssetId: source.videoAssetId } : { photoAssetIds: source.photoAssetIds };
  return db.transaction(async (tx) => {
    const [made] = await tx
      .insert(musicMix)
      .values({ ...owner, fingerprint, ...media, choice })
      .onConflictDoNothing({ target: [musicMix.workspaceId, musicMix.fingerprint] })
      .returning();
    if (made) {
      await emit(tx, "media.render", { kind: "music_mix", mixId: made.id }, { ...owner, dedupeKey: `music_mix:${made.id}` });
      return made;
    }
    const [found] = await tx.select().from(musicMix).where(and(eq(musicMix.workspaceId, owner.workspaceId), eq(musicMix.fingerprint, fingerprint)));
    return found;
  });
}

/** Past this, a queued mix is reported as stuck rather than waited on forever. */
export const MIX_PATIENCE_MS = 30 * 60_000;

export const mixIsStuck = (m: Pick<MusicMix, "state" | "createdAt">, now = Date.now()) => m.state === "queued" && now - m.createdAt.getTime() > MIX_PATIENCE_MS;
