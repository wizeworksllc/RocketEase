"use server";

/*
 * "Make with AI" › Video: a short clip from a brief, optionally started from
 * one of your photos. Every spend goes through createMediaJob, so the
 * ceiling, the routing and the rights checks are the same as everywhere.
 * The clip lands in the library; "Use in a post" attaches it to a draft.
 */
import { z } from "zod";
import { fail, guard, type ActionState } from "@/lib/actions/content/shared";
import { loadBrandKit } from "@/lib/brand/load";
import { brandImagePrompt } from "@/lib/brand/prompt";
import { hasFeature } from "@/lib/features";
import { createMediaJob } from "@/lib/media/jobs";
import { CLIP_SECONDS } from "@/lib/make/constants";
import { requireCapability } from "@/lib/session";

const schema = z.object({
  workspaceId: z.string().min(1),
  brief: z.string().trim().min(3, "Say what the clip should show.").max(1500),
  photoAssetId: z.string().trim().min(1).max(64).optional(),
  seconds: z.coerce.number().refine((n) => (CLIP_SECONDS as readonly number[]).includes(n), "Pick a length."),
  aspect: z.enum(["9:16", "1:1", "16:9"]).default("9:16"),
});

export async function makeClip(input: z.input<typeof schema>): Promise<ActionState & { mediaJobId?: string }> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "That can't be made.");
  const d = parsed.data;
  return guard(async () => {
    const ctx = await requireCapability(d.workspaceId, "content.create");
    if (!(await hasFeature(ctx.workspace.organizationId, "media.generation"))) return fail("Making videos with AI isn't available for this organization.");
    const style = brandImagePrompt(await loadBrandKit(d.workspaceId));
    const created = await createMediaJob({
      organizationId: ctx.workspace.organizationId,
      workspaceId: d.workspaceId,
      userId: ctx.session.user.id,
      spec: {
        // A photo makes it the product moving; words alone make a scene.
        jobKind: d.photoAssetId ? "product_motion" : "broll",
        prompt: [d.brief, style].filter(Boolean).join("\n\n"),
        references: d.photoAssetId ? [{ assetId: d.photoAssetId, role: "product" }] : [],
        durationSeconds: d.seconds,
        aspect: d.aspect,
        count: 1,
        altText: d.brief.slice(0, 200),
      },
    });
    if ("error" in created) return fail(created.error);
    return { ok: "Making your clip. It takes a few minutes.", mediaJobId: created.mediaJobId };
  });
}
