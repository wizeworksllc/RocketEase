"use server";

import { enqueueInsightsIngests } from "@/lib/analytics/schedule";
import { requireWorkspace } from "@/lib/session";
import { guard, type ActionState } from "./content/shared";

/** Ask the worker to re-pull insights for this workspace's channels now. */
export async function refreshInsightsNow(workspaceId: string): Promise<ActionState> {
  return guard(async () => {
    await requireWorkspace(workspaceId);
    const { queued, waiting } = await enqueueInsightsIngests(workspaceId);
    const plural = (n: number) => `${n} channel${n > 1 ? "s" : ""}`;
    const paused = waiting ? ` ${plural(waiting)} hit the network's rate limit and will refresh on ${waiting > 1 ? "their" : "its"} own once it clears.` : "";
    if (queued) return { ok: `Refreshing ${plural(queued)}. Numbers update in a few seconds.${paused}` };
    return { ok: waiting ? paused.trim() : "No channels can provide insights yet." };
  });
}
