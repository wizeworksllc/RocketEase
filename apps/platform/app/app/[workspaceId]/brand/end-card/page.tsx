import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { workspace } from "@/db/schema/app";
import { EndCardEditor, type EndCardPageData } from "@/components/brand/end-card/editor";
import { readBrandKit } from "@/lib/brand/read";
import { brandTool } from "@/lib/brand/sections";
import { LOGO_LABEL } from "@/lib/brand/types";
import { followHandle, linkChoices, LOGO_ORDER, readEndCard } from "@/lib/media/end-card/settings";
import { hasCapability, requireWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "End card" };

const APPS = [{ placement: "meta_reels_9x16", label: "Reels", network: "meta" }, { placement: "tiktok_infeed_9x16", label: "TikTok", network: "tiktok" }, { placement: "youtube_shorts_9x16", label: "Shorts", network: "youtube" }] as const;

/** A Brand tool like Link in bio: built FROM the kit, so it lives beside it. */
export default async function EndCardPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const ctx = await requireWorkspace(workspaceId);
  const tool = brandTool("end-card");
  const [ws] = await db.select({ settings: workspace.settings }).from(workspace).where(eq(workspace.id, workspaceId));
  const kit = readBrandKit(ws?.settings ?? {});
  const data: EndCardPageData = {
    workspaceId,
    canEdit: hasCapability(ctx.workspace, "workspace.settings"),
    settings: readEndCard(ws?.settings, kit),
    links: linkChoices(kit),
    apps: APPS.map((a) => ({ placement: a.placement, label: a.label, handle: followHandle(kit, a.network) })),
    logos: [...LOGO_ORDER.map((role) => ({ role, label: LOGO_LABEL[role], inKit: Boolean(kit.visual.logos.find((l) => l.role === role)?.key) })), { role: "name", label: "Brand name as text", inKit: true }],
  };
  return (
    <section aria-labelledby="ec-title" className="min-w-0">
      <h2 id="ec-title" className="text-xl font-bold tracking-tight">{tool.label}</h2>
      <p className="mt-1 text-sm text-secondary">{tool.blurb}</p>
      <EndCardEditor data={data} />
    </section>
  );
}
