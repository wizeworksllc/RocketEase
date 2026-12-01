/*
 * The server half of "no surprise bills" for a talking video: the page blocks
 * Make when the month's limit is short, and so does the action behind it.
 */
import "server-only";
import type { Presenter, UgcVideo } from "@/db/schema/ugc";
import { checkAiBudget } from "@/lib/ai/usage/meter";
import { modelsAvailableFor } from "@/lib/media/jobs";
import { estimateUgc } from "./estimate";
import { lineStatuses } from "./status";

const n = (v: number) => Math.round(v).toLocaleString("en-US");

/** Why the month's credits cannot cover this video, or null when they can (or no rate is set). */
export async function creditShortfall(video: UgcVideo, face: Presenter): Promise<string | null> {
  const statuses = await lineStatuses(video, face);
  const est = estimateUgc(video.lines, video.voiceModelKey, modelsAvailableFor("performance")[0]?.key ?? null, statuses);
  if (est.credits === null || est.credits === 0) return null;
  const budget = await checkAiBudget(video.workspaceId);
  if (est.credits <= budget.remaining) return null;
  return `This video needs about ${n(est.credits)} credits, and ${n(budget.remaining)} are left this month. Raise the limit, or make the script shorter.`;
}
