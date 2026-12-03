import type { Metadata } from "next";
import { Suspense } from "react";
import { and, count, eq, type SQL } from "drizzle-orm";
import { LibraryScreen, type AssetCard, type LibraryData } from "@/components/library-screen";
import { QueryToast } from "@/components/query-toast";
import { db } from "@/db";
import { asset, folder, tag } from "@/db/schema/assets";
import { hasCapability, requireWorkspace, type WorkspaceContext } from "@/lib/session";
import { loadBrandKit } from "@/lib/brand/store";
import { canGenerate } from "@/lib/media/jobs";
import { imageUnitEstimate } from "@/lib/media/estimate";
import { recentGenerations } from "@/lib/media/recent";
import { canvaAppConfig } from "@/lib/import/canva";
import { ownSource } from "@/lib/import/sources";
import { assetUsage, filtersFor, liveAssets, orderFor, type SP } from "./query";
import { libraryCounts } from "./counts";
import { buildCards, cardRows, recentCards, type CardContext } from "./cards";

export const metadata: Metadata = { title: "Media" };

const PAGE = 12;

export default async function ContentPage({ params, searchParams }: { params: Promise<{ workspaceId: string }>; searchParams: Promise<SP> }) {
  const { workspaceId } = await params;
  const sp = await searchParams;
  const ctx = await requireWorkspace(workspaceId);
  const data = await loadLibrary(ctx, sp);
  return (
    <Suspense>
      <QueryToast ok={sp.ok === "canva_connected" ? "Canva connected. Pick designs with Import from Canva." : null} error={sp.error ?? null} />
      <LibraryScreen data={data} />
    </Suspense>
  );
}

/** One page of cards, and the selected file even when it sits on another page. */
async function loadGrid(live: SQL, where: SQL[], sp: SP, cards: CardContext) {
  const page = Math.max(1, Number(sp.page ?? 1));
  const [[{ n: matched }], rows] = await Promise.all([
    db.select({ n: count() }).from(asset).where(and(...where)),
    cardRows(and(...where)!).orderBy(orderFor(sp.sort)).limit(PAGE).offset((page - 1) * PAGE),
  ]);
  const assets = await buildCards(rows, cards);
  let selected: AssetCard | null = assets.find((c) => c.id === sp.asset) ?? null;
  if (!selected && sp.asset) {
    const extra = await cardRows(and(eq(asset.id, sp.asset), live)!).limit(1);
    selected = (await buildCards(extra, cards))[0] ?? null;
  }
  return { assets, selected, matched: Number(matched), page };
}

async function loadLibrary(ctx: WorkspaceContext, sp: SP): Promise<LibraryData> {
  const workspaceId = ctx.workspace.id;
  const live = liveAssets(workspaceId);
  const [kit, tags, folders, usage, counts] = await Promise.all([
    loadBrandKit(workspaceId),
    db.select().from(tag).where(eq(tag.workspaceId, workspaceId)).orderBy(tag.name),
    db.select().from(folder).where(eq(folder.workspaceId, workspaceId)).orderBy(folder.name),
    assetUsage(workspaceId),
    libraryCounts(workspaceId, live),
  ]);
  const grid = await loadGrid(live, filtersFor(live, sp, tags, usage), sp, { usage, tagById: new Map(tags.map((t) => [t.id, t.name])) });
  return {
    workspaceId,
    timezone: ctx.workspace.timezone,
    canEdit: hasCapability(ctx.workspace, "content.edit"),
    canPublish: hasCapability(ctx.workspace, "content.publish") || ctx.workspace.role === "creator",
    tabs: { all: counts.total, images: counts.images, videos: counts.videos, drafts: counts.drafts, templates: 0, copy: 0 },
    collections: folders.map((f) => ({ id: f.id, name: f.name, count: counts.inFolder(f.id) })),
    smart: { expiring: counts.expiring, review: counts.review, unused: Math.max(0, counts.total - usage.size), used: usage.size },
    ...grid,
    // Needs no concept and no text model: the action checks canGenerate, not aiConfigured.
    imageGeneration: { enabled: canGenerate("scene_still"), estimate: await imageUnitEstimate(workspaceId) },
    // No quick video button: one-click video spend was judged a cost trap (user decision, 2026-09-01).
    videoGeneration: { enabled: canGenerate("hero_shot") },
    // A failed job has to be visible somewhere, and this is where the toast says to look (docs/bugs/B-007).
    generations: await recentGenerations(workspaceId),
    canva: await canvaStatus(workspaceId, ctx.session.user.id),
    pageSize: PAGE,
    recent: await recentCards(live),
    allTags: tags.map((t) => t.name),
    brand: { logos: kit.visual.logos.length, palette: kit.visual.palette.slice(0, 6).map((c) => c.hex), fonts: [kit.visual.typography.headingFamily, kit.visual.typography.bodyFamily].filter(Boolean), assets: kit.assets.assetIds.length },
    query: { q: sp.q ?? "", tab: sp.tab ?? "all", folder: sp.folder ?? "", smart: sp.smart ?? "", sort: sp.sort ?? "newest", tag: sp.tag ?? "" },
  };
}

/** The Canva button's state: off when the server has no integration, else this person's own connection. */
async function canvaStatus(workspaceId: string, userId: string): Promise<LibraryData["canva"]> {
  if (!canvaAppConfig()) return { configured: false, source: null };
  const src = await ownSource(workspaceId, userId);
  return { configured: true, source: src ? { id: src.id, name: src.name } : null };
}
