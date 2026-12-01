/*
 * Loader for the UGC video editor. The beta gate, the row, and everything the
 * page shows, with presigned URLs for pictures and the cut. Never a key.
 */
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { contentItem } from "@/db/schema/content";
import { ugcVideo, type Presenter } from "@/db/schema/ugc";
import { aiConfigured } from "@/lib/ai/client";
import { hasFeature } from "@/lib/features";
import { canGenerate, modelsAvailableFor } from "@/lib/media/jobs";
import { readPlan } from "@/lib/media/plan/schema";
import { requireWorkspace } from "@/lib/session";
import { presignGet } from "@/lib/storage";
import { listPresenters } from "@/lib/ugc/presenters";
import { presenterConsent } from "@/lib/ugc/rules";
import { estimateUgc, lineStatuses } from "@/lib/ugc/status";
import { validVoice, voiceOptions } from "@/lib/ugc/voices";
import type { LibraryPick, PresenterCard, UgcEditorData } from "@/components/ugc/types";

export type UgcLoad = { kind: "ok"; data: UgcEditorData } | { kind: "absent" };

const url = (key: string | undefined) => (key ? presignGet(key).catch(() => null) : Promise.resolve(null));

export async function presenterCards(workspaceId: string, rows: Presenter[], usage: "organic" | "paid"): Promise<PresenterCard[]> {
  const portraits = rows.length ? await db.select({ id: asset.id, key: asset.storageKey }).from(asset).where(and(eq(asset.workspaceId, workspaceId), inArray(asset.id, rows.map((r) => r.portraitAssetId)))) : [];
  const keyOf = new Map(portraits.map((p) => [p.id, p.key]));
  const now = new Date();
  return Promise.all(rows.map(async (p) => {
    const d = presenterConsent(p, usage, now);
    const note = p.kind === "synthetic" ? "Synthetic" : `Real person${p.expiresAt ? ` · consent to ${p.expiresAt.toISOString().slice(0, 10)}` : ""}`;
    return { id: p.id, label: p.label, kind: p.kind, portraitUrl: await url(keyOf.get(p.portraitAssetId)), usable: d.allowed, reason: d.allowed ? "" : d.message, note, voice: validVoice(p.voiceModelKey, p.vendorVoice) };
  }));
}

async function libraryPicks(workspaceId: string): Promise<LibraryPick[]> {
  const rows = await db
    .select({ id: asset.id, fileName: asset.fileName, kind: asset.kind, key: asset.storageKey })
    .from(asset)
    .where(and(eq(asset.workspaceId, workspaceId), inArray(asset.kind, ["image", "video"]), eq(asset.uploadStatus, "ready"), isNull(asset.deletedAt)))
    .orderBy(desc(asset.createdAt))
    .limit(60);
  return Promise.all(rows.map(async (r) => ({ id: r.id, fileName: r.fileName, kind: r.kind as LibraryPick["kind"], url: await url(r.key) })));
}

/** The latest Reels render on the draft, as a playable URL. */
async function cutOf(contentItemId: string | null): Promise<UgcEditorData["cut"]> {
  if (!contentItemId) return null;
  const [item] = await db.select({ adPlan: contentItem.adPlan }).from(contentItem).where(eq(contentItem.id, contentItemId));
  const render = readPlan(item?.adPlan)?.renders.filter((r) => r.placement === "meta_reels_9x16").at(-1);
  if (!render) return null;
  const [file] = await db.select({ key: asset.storageKey }).from(asset).where(eq(asset.id, render.assetId));
  return { url: await url(file?.key), renderedAt: render.renderedAt };
}

export async function loadUgcEditor(workspaceId: string, ugcId: string): Promise<UgcLoad> {
  const ctx = await requireWorkspace(workspaceId);
  if (!(await hasFeature(ctx.workspace.organizationId, "media.generation"))) return { kind: "absent" };
  const [row] = await db.select().from(ugcVideo).where(and(eq(ugcVideo.id, ugcId), eq(ugcVideo.workspaceId, workspaceId)));
  if (!row) return { kind: "absent" };

  const presenters = await listPresenters(workspaceId);
  const face = presenters.find((p) => p.id === row.presenterId) ?? null;
  const [cards, library, statuses, cut] = await Promise.all([presenterCards(workspaceId, presenters, row.usage), libraryPicks(workspaceId), lineStatuses(row, face), cutOf(row.contentItemId)]);
  return {
    kind: "ok",
    data: {
      workspaceId,
      ugcId,
      title: row.title,
      state: row.state,
      error: row.error,
      lines: row.lines,
      presenterId: row.presenterId,
      voiceModelKey: row.voiceModelKey,
      vendorVoice: row.vendorVoice,
      usage: row.usage,
      brief: row.brief ?? null,
      presenters: cards,
      voices: voiceOptions(),
      library,
      statuses,
      estimate: estimateUgc(row.lines, row.voiceModelKey, modelsAvailableFor("performance")[0]?.key ?? null),
      cut,
      contentItemId: row.contentItemId,
      aiReady: aiConfigured(),
      canPerform: canGenerate("performance"),
    },
  };
}
