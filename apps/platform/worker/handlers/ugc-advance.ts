/*
 * One step of a UGC video. While takes render it re-queues itself; it stops on
 * a finished cut, a failure (written to the row in words a person can act on),
 * or a video nobody is rendering any more.
 */
import { db } from "@/db";
import { emit } from "@/lib/jobs/outbox";
import type { JobPayloads } from "@/lib/jobs/queues";
import { advanceUgc } from "@/lib/ugc/advance";
import { ugcVideo } from "@/db/schema/ugc";
import { eq } from "drizzle-orm";
import type { HandlerContext } from "./index";

/** A presenter clip takes minutes; a voice takes seconds. Twenty seconds splits the difference. */
export const UGC_STEP_MS = 20_000;

export async function ugcAdvance(data: JobPayloads["ugc.advance"], ctx: HandlerContext) {
  const l = ctx.log.child({ ugcId: data.ugcId });
  const result = await advanceUgc(data.ugcId);
  if (result.state === "failed") return l.warn("ugc video stopped", { reason: result.reason });
  if (result.state !== "waiting") return l.info("ugc video step", { state: result.state });

  const [row] = await db.select({ o: ugcVideo.organizationId, w: ugcVideo.workspaceId }).from(ugcVideo).where(eq(ugcVideo.id, data.ugcId));
  if (!row) return;
  await emit(db, "ugc.advance", { ugcId: data.ugcId }, {
    organizationId: row.o,
    workspaceId: row.w,
    dedupeKey: `ugc.advance:${data.ugcId}`,
    runAt: new Date(Date.now() + UGC_STEP_MS),
  });
}
