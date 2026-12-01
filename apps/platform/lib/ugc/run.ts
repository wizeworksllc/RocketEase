/*
 * One press of "Make video" is one RUN, identified by renderStartedAt.
 *
 * A worker pass can take minutes (ffmpeg, assembly). If the person stops and
 * presses Make again meanwhile, the old pass must not spend, fail or finish
 * the new run, so every write and every spend is checked against its run.
 */
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { ugcVideo, type UgcVideo } from "@/db/schema/ugc";

export type RunToken = { id: string; startedAt: Date | null };

export const tokenOf = (v: Pick<UgcVideo, "id" | "renderStartedAt">): RunToken => ({ id: v.id, startedAt: v.renderStartedAt });

/** WHERE clause: this video, still rendering, for the same press. */
export const sameRun = (t: RunToken) =>
  and(eq(ugcVideo.id, t.id), eq(ugcVideo.state, "rendering"), t.startedAt ? eq(ugcVideo.renderStartedAt, t.startedAt) : isNull(ugcVideo.renderStartedAt));

export async function stillRunning(t: RunToken): Promise<boolean> {
  const [row] = await db.select({ id: ugcVideo.id }).from(ugcVideo).where(sameRun(t));
  return Boolean(row);
}

/** Marks THIS run failed; a newer run is left alone. */
export async function failRun(t: RunToken, reason: string): Promise<void> {
  await db.update(ugcVideo).set({ state: "failed", error: reason, updatedAt: new Date() }).where(sameRun(t));
}

/** Avatar renders take minutes, not hours. Past this the run is stuck, and saying so beats spinning. */
export const RUN_DEADLINE_MS = 60 * 60 * 1000;
