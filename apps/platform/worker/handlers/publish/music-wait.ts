import { eq } from "drizzle-orm";
import { db } from "@/db";
import { postVariant, publishJob } from "@/db/schema/content";
import { emit } from "@/lib/jobs/outbox";
import type { HandlerContext } from "../index";
import type { Item, Job, Variant } from "./outcome";

/** How often a publish looks again while its music mix renders. */
export const MUSIC_WAIT_SECONDS = 30;

/**
 * The music is still being mixed: come back shortly. Not a failure, so the
 * attempt count does not move — lib/music/publish.ts decides when waiting ends.
 */
export async function deferForMusic(job: Job, v: Variant, item: Item, l: HandlerContext["log"]) {
  const at = new Date(Date.now() + MUSIC_WAIT_SECONDS * 1000);
  await db.transaction(async (tx) => {
    await tx.update(publishJob).set({ state: "canceled", finishedAt: new Date() }).where(eq(publishJob.id, job.id));
    await tx.update(postVariant).set({ status: "scheduled", updatedAt: new Date() }).where(eq(postVariant.id, v.id));
    const [next] = await tx.insert(publishJob).values({ workspaceId: item.workspaceId, variantId: v.id, versionId: job.versionId, scheduledFor: at, attempt: job.attempt }).returning({ id: publishJob.id });
    await emit(tx, "publish.execute", { publishJobId: next.id }, { organizationId: item.organizationId, workspaceId: item.workspaceId, dedupeKey: `publish:${next.id}`, runAt: at });
  });
  l.info("waiting for the music mix", { inSeconds: MUSIC_WAIT_SECONDS });
}
