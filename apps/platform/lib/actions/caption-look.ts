"use server";

import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { workspace } from "@/db/schema/app";
import { audit } from "@/lib/audit";
import { loadWorkspaceSettings } from "@/lib/brand/load";
import { brandCaptionLook } from "@/lib/media/captions/look";
import { CAPTION_POSITIONS, CAPTION_SIZES, CAPTION_STYLES } from "@/lib/media/plan/types";
import { requireCapability } from "@/lib/session";
import { fail, guard, type ActionState } from "./content/shared";

const schema = z.object({
  workspaceId: z.string().min(1),
  look: z.object({ style: z.enum(CAPTION_STYLES), position: z.enum(CAPTION_POSITIONS), size: z.enum(CAPTION_SIZES) }),
});

/**
 * The workspace's default caption look, on `workspace.settings.captionLook`.
 * A single-key jsonb merge, so a concurrent brand-kit save is never overwritten.
 */
export async function saveBrandCaptionLook(input: z.input<typeof schema>): Promise<ActionState> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail("That caption look can't be saved.");
  const { workspaceId, look } = parsed.data;

  return guard(async () => {
    const ctx = await requireCapability(workspaceId, "content.edit");
    const before = brandCaptionLook(await loadWorkspaceSettings(workspaceId));
    await db
      .update(workspace)
      .set({ settings: sql`${workspace.settings} || ${JSON.stringify({ captionLook: look })}::jsonb`, updatedAt: new Date() })
      .where(eq(workspace.id, workspaceId));
    await audit({
      action: "workspace.caption_look",
      actorUserId: ctx.session.user.id,
      organizationId: ctx.workspace.organizationId,
      workspaceId,
      targetType: "workspace",
      targetId: workspaceId,
      summary: { before, after: look },
    });
    revalidatePath(`/app/${workspaceId}`, "layout");
    return { ok: "Caption look saved." };
  });
}
