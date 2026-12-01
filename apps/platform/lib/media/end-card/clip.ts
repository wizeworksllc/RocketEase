/*
 * A plan's end card, ready for assembly. Read at render time, so a change in
 * Brand › End card reaches the next render of every video that has one.
 */
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { workspace } from "@/db/schema/app";
import type { BrandKit } from "@/lib/brand/types";
import type { Placement } from "@/lib/media/canvas/specs";
import type { AdPlan } from "@/lib/media/plan/types";
import type { EndCardClip } from "@/lib/media/video/end-card";
import { getObjectBuffer } from "@/lib/storage";
import { renderEndCard } from "./render";
import { END_CARD_FADE_MS, readEndCard } from "./settings";

export const readLogo = (key: string) => getObjectBuffer(key).catch(() => null);

export async function brandNameOf(workspaceId: string, kit: BrandKit | null) {
  const [ws] = await db.select({ name: workspace.name, settings: workspace.settings }).from(workspace).where(eq(workspace.id, workspaceId));
  return { name: kit?.identity?.displayName?.trim() || ws?.name || "", settings: ws?.settings ?? null };
}

export async function endCardClip(input: { workspaceId: string; plan: AdPlan; placement: Placement; kit: BrandKit | null }): Promise<EndCardClip | undefined> {
  if (!input.plan.endCard) return undefined;
  const ws = await brandNameOf(input.workspaceId, input.kit);
  const settings = readEndCard(ws.settings, input.kit);
  const card = await renderEndCard({ kit: input.kit, settings, cta: input.plan.endCard.cta ?? settings.cta, brandName: ws.name, placement: input.placement, readLogo });
  return { png: card.png, fadeMs: END_CARD_FADE_MS, holdMs: settings.holdMs };
}
