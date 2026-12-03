"use server";

/*
 * "Use in a post": making a video is one step of making a post, not a post.
 *
 * Pressing it accepts the cut (M12.6: a render is a preview until a person
 * says yes) and puts it on the video's draft with the script as the text, the
 * video's title as the post title and the AI label set. The person then
 * finishes the post in Create post. Nothing is published from here.
 */
import { titleSource, videoTitle } from "@/lib/ugc/title";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { contentItem, type SyntheticMedia } from "@/db/schema/content";
import { ugcVideo } from "@/db/schema/ugc";
import { audit } from "@/lib/audit";
import { loadBrandKit } from "@/lib/brand/load";
import { hasFeature } from "@/lib/features";
import { withAcceptances } from "@/lib/media/plan/acceptance";
import { readPlan } from "@/lib/media/plan/schema";
import { workspacePath } from "@/lib/nav";
import { requireCapability } from "@/lib/session";
import { fail, guard, type ActionState } from "@/lib/actions/content/shared";

const REELS = "meta_reels_9x16" as const;
const schema = z.object({ workspaceId: z.string().min(1), ugcId: z.string().min(1) });

type Result = ActionState & { href?: string };

export async function putVideoInPost(input: z.input<typeof schema>): Promise<Result> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail("Invalid request");
  const { workspaceId, ugcId } = parsed.data;
  return guard(async () => {
    const ctx = await requireCapability(workspaceId, "content.create");
    if (!(await hasFeature(ctx.workspace.organizationId, "media.generation"))) return fail("Making videos with AI isn't available for this organization.");
    const [video] = await db.select().from(ugcVideo).where(and(eq(ugcVideo.id, ugcId), eq(ugcVideo.workspaceId, workspaceId)));
    if (!video?.contentItemId || video.state !== "ready") return fail("This video isn't ready yet.");
    const [item] = await db.select().from(contentItem).where(and(eq(contentItem.id, video.contentItemId), eq(contentItem.workspaceId, workspaceId), isNull(contentItem.deletedAt)));
    const plan = readPlan(item?.adPlan);
    const cut = plan?.renders.filter((r) => r.placement === REELS).at(-1);
    if (!item || !plan || !cut) return fail("The finished video is missing. Make it again.");
    const href = workspacePath(workspaceId, `create?item=${item.id}&from=make`);
    if (item.status !== "draft") return { ok: "This video is already in a post.", href };

    const accepted = withAcceptances(plan, await loadBrandKit(workspaceId), [REELS], ctx.session.user.id);
    if ("error" in accepted) return fail(accepted.error);
    const label: SyntheticMedia = { flag: "synthetic_media", note: "Made with AI in RocketEase", setBy: ctx.session.user.id, setAt: new Date().toISOString() };
    await db
      .update(contentItem)
      .set({
        adPlan: accepted.plan,
        sharedAssetIds: [cut.assetId],
        title: videoTitle(video.title, titleSource(video.lines, video.brief), titleSource(video.lines, video.brief), ctx.workspace.timezone),
        sharedText: item.sharedText.trim() ? item.sharedText : video.lines.map((l) => l.text.trim()).join(" "),
        syntheticMedia: item.syntheticMedia?.flag === "synthetic_media" ? item.syntheticMedia : label,
        updatedAt: new Date(),
      })
      .where(eq(contentItem.id, item.id));
    await audit({
      action: "content.update",
      actorUserId: ctx.session.user.id,
      organizationId: ctx.workspace.organizationId,
      workspaceId,
      targetType: "content_item",
      targetId: item.id,
      summary: { note: "video used in a post", after: { ugcId, assetId: cut.assetId } },
    });
    return { ok: "Your video is in the post. Check the text, then pick where and when.", href };
  });
}
