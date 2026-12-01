"use server";

/*
 * Draft a UGC script with AI. The draft REPLACES the lines on screen only
 * after the person asked for it, and every line stays editable: the model
 * drafts, a person decides what is said.
 */
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { ugcVideo } from "@/db/schema/ugc";
import { AI_UNAVAILABLE, generate } from "@/lib/ai/client";
import { loadBrandContext } from "@/lib/ai/context";
import { hasFeature } from "@/lib/features";
import { requireCapability } from "@/lib/session";
import { fail, guard, type ActionState } from "@/lib/actions/content/shared";
import { ANGLES, readUgcScript, SCRIPT_SECONDS, ugcScriptPrompt } from "@/lib/ugc/script-prompt";

const schema = z.object({
  workspaceId: z.string().min(1),
  ugcId: z.string().min(1),
  product: z.string().trim().min(3, "Say what the product is.").max(1200),
  audience: z.string().trim().max(300).default(""),
  angle: z.enum(Object.keys(ANGLES) as [keyof typeof ANGLES, ...(keyof typeof ANGLES)[]]),
  seconds: z.coerce.number().refine((n) => (SCRIPT_SECONDS as readonly number[]).includes(n), "Pick a length."),
});

export async function writeUgcScript(input: z.input<typeof schema>): Promise<ActionState> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "That brief can't be used.");
  const { workspaceId, ugcId, ...brief } = parsed.data;

  return guard(async () => {
    const ctx = await requireCapability(workspaceId, "content.edit");
    if (!(await hasFeature(ctx.workspace.organizationId, "media.generation"))) return fail("UGC video isn't available for this organization.");
    const [row] = await db.select().from(ugcVideo).where(and(eq(ugcVideo.id, ugcId), eq(ugcVideo.workspaceId, workspaceId)));
    if (!row) return fail("That video no longer exists.");
    if (row.state === "rendering") return fail("This video is being made. Stop it first to change the script.");

    const brand = await loadBrandContext(workspaceId, ctx.workspace.timezone);
    const res = await generate(ugcScriptPrompt(brief, brand.voice, brand.brand), {
      organizationId: ctx.workspace.organizationId,
      workspaceId,
      userId: ctx.session.user.id,
      kind: "generate_video",
    });
    if ("error" in res) return fail(res.error);
    const script = readUgcScript(res.text, brief.seconds);
    if (!script) return fail(AI_UNAVAILABLE);

    await db.update(ugcVideo).set({ title: script.title, lines: script.lines, brief, updatedAt: new Date() }).where(eq(ugcVideo.id, row.id));
    return { ok: `Drafted ${script.lines.length} lines. Read them before you make the video.` };
  });
}
