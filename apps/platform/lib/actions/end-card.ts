"use server";

/*
 * Brand › End card: save it, and draw a preview with the SAME renderer the
 * video uses, so what the page shows is what the video gets.
 */
import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import sharp from "sharp";
import { z } from "zod";
import { db } from "@/db";
import { workspace } from "@/db/schema/app";
import { audit } from "@/lib/audit";
import { readBrandKit } from "@/lib/brand/read";
import { PLACEMENTS } from "@/lib/media/canvas/specs";
import { brandNameOf, readLogo } from "@/lib/media/end-card/clip";
import { renderEndCard } from "@/lib/media/end-card/render";
import { END_CARD_BACKGROUNDS, END_CARD_HOLDS, END_CARD_LIMITS, readEndCard, type EndCardSettings } from "@/lib/media/end-card/settings";
import { requireCapability, requireWorkspace } from "@/lib/session";
import { fail, guard, type ActionState } from "./content/shared";

const card = z.object({
  on: z.boolean(),
  cta: z.string().trim().max(END_CARD_LIMITS.cta),
  link: z.string().trim().max(END_CARD_LIMITS.link),
  follow: z.boolean(),
  background: z.enum(END_CARD_BACKGROUNDS),
  holdMs: z.union(END_CARD_HOLDS.map((h) => z.literal(h)) as [z.ZodLiteral<2000>, z.ZodLiteral<2500>, z.ZodLiteral<3000>]),
});

const saveSchema = z.object({ workspaceId: z.string().min(1), card });

/** A single-key jsonb merge, so a brand-kit save running at the same time is never lost. */
export async function saveEndCard(input: z.input<typeof saveSchema>): Promise<ActionState> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "That end card can't be saved.");
  const { workspaceId } = parsed.data;
  return guard(async () => {
    const ctx = await requireCapability(workspaceId, "workspace.settings");
    const [ws] = await db.select({ settings: workspace.settings }).from(workspace).where(eq(workspace.id, workspaceId));
    const kit = readBrandKit(ws?.settings ?? {});
    const before = readEndCard(ws?.settings, kit);
    const after = readEndCard({ endCard: parsed.data.card }, kit);
    await db.update(workspace).set({ settings: sql`${workspace.settings} || ${JSON.stringify({ endCard: after })}::jsonb`, updatedAt: new Date() }).where(eq(workspace.id, workspaceId));
    await audit({ action: "workspace.end_card", actorUserId: ctx.session.user.id, organizationId: ctx.workspace.organizationId, workspaceId, targetType: "workspace", targetId: workspaceId, summary: { before, after } });
    revalidatePath(`/app/${workspaceId}`, "layout");
    return { ok: "End card saved." };
  });
}

const previewSchema = z.object({ workspaceId: z.string().min(1), placement: z.enum(PLACEMENTS), card: card.partial().optional(), cta: z.string().trim().max(END_CARD_LIMITS.cta).nullable().optional() });

export type EndCardPreview = { uri: string; logo: string } | { error: string };

/** The saved card, with any unsaved edits on top, drawn small. */
export async function previewEndCard(input: z.input<typeof previewSchema>): Promise<EndCardPreview> {
  const parsed = previewSchema.safeParse(input);
  if (!parsed.success) return { error: "That preview can't be drawn." };
  const { workspaceId, placement, card: edits, cta } = parsed.data;
  try {
    await requireWorkspace(workspaceId);
    const [ws] = await db.select({ settings: workspace.settings }).from(workspace).where(eq(workspace.id, workspaceId));
    const kit = readBrandKit(ws?.settings ?? {});
    const settings: EndCardSettings = { ...readEndCard(ws?.settings, kit), ...edits };
    const { name } = await brandNameOf(workspaceId, kit);
    const drawn = await renderEndCard({ kit, settings, cta: cta || settings.cta, brandName: name, placement, readLogo });
    const small = await sharp(drawn.png).resize(360).png().toBuffer();
    return { uri: `data:image/png;base64,${small.toString("base64")}`, logo: drawn.logo };
  } catch {
    return { error: "The preview could not be drawn." };
  }
}
