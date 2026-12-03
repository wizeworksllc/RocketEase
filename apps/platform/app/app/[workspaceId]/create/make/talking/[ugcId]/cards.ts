/*
 * The pieces of the "Person talking" page that read storage: face cards,
 * library thumbnails and the finished cut, each with a presigned URL.
 */
import { notStockPortrait } from "@/lib/ugc/stock-filter";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { contentItem } from "@/db/schema/content";
import type { Presenter } from "@/db/schema/ugc";
import { readPlan } from "@/lib/media/plan/schema";
import { presignGet } from "@/lib/storage";
import { presenterConsent } from "@/lib/ugc/rules";
import { STOCK_FACES } from "@/lib/ugc/stock-faces";
import { validVoice } from "@/lib/ugc/voices";
import type { FaceCard, LibraryPick, TalkingData } from "@/components/make/talking/types";

const url = (key: string | undefined) => (key ? presignGet(key).catch(() => null) : Promise.resolve(null));

const MONTH = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

function noteFor(p: Presenter): string {
  if (p.stockKey) return "Ready-made";
  if (p.kind === "synthetic") return "Made by AI";
  return p.expiresAt ? `Real person · until ${MONTH.format(p.expiresAt)}` : "Real person";
}

/** Ready-made faces first, then the workspace's own, newest first. Retired faces are left out. */
export async function faceCards(workspaceId: string, rows: Presenter[], usage: "organic" | "paid", own: { modelKey: string; vendorVoice: string }[] = []): Promise<FaceCard[]> {
  const rank = (p: Presenter) => (p.stockKey ? STOCK_FACES.findIndex((f) => f.key === p.stockKey) : STOCK_FACES.length);
  const live = rows.filter((p) => !p.revokedAt).sort((a, b) => rank(a) - rank(b));
  const ids = live.map((r) => r.portraitAssetId);
  const portraits = ids.length ? await db.select({ id: asset.id, key: asset.storageKey }).from(asset).where(and(eq(asset.workspaceId, workspaceId), inArray(asset.id, ids))) : [];
  const keyOf = new Map(portraits.map((p) => [p.id, p.key]));
  const now = new Date();
  return Promise.all(live.map(async (p) => {
    const d = presenterConsent(p, usage, now);
    const portraitUrl = p.stockKey ? `/faces/${p.stockKey}.jpg` : await url(keyOf.get(p.portraitAssetId));
    return { id: p.id, label: p.label, kind: p.kind, stockKey: p.stockKey, portraitUrl, usable: d.allowed, reason: d.allowed ? "" : d.message, note: noteFor(p), voice: validVoice(p.voiceModelKey, p.vendorVoice, own) };
  }));
}

/** Pictures and clips for a line, newest first, as thumbnails. */
export async function libraryPicks(workspaceId: string): Promise<LibraryPick[]> {
  const rows = await db
    .select({ id: asset.id, fileName: asset.fileName, kind: asset.kind, key: asset.storageKey })
    .from(asset)
    .where(and(eq(asset.workspaceId, workspaceId), inArray(asset.kind, ["image", "video"]), eq(asset.uploadStatus, "ready"), isNull(asset.deletedAt), notStockPortrait(workspaceId)))
    .orderBy(desc(asset.createdAt))
    .limit(40);
  return Promise.all(rows.map(async (r) => ({ id: r.id, fileName: r.fileName, kind: r.kind as LibraryPick["kind"], url: await url(r.key) })));
}

/** The latest Reels render on the draft, as a playable URL. */
export async function cutOf(contentItemId: string | null): Promise<TalkingData["cut"]> {
  if (!contentItemId) return null;
  const [item] = await db.select({ adPlan: contentItem.adPlan }).from(contentItem).where(eq(contentItem.id, contentItemId));
  const render = readPlan(item?.adPlan)?.renders.filter((r) => r.placement === "meta_reels_9x16").at(-1);
  if (!render) return null;
  const [file] = await db.select({ key: asset.storageKey, seconds: asset.durationSeconds }).from(asset).where(and(eq(asset.id, render.assetId), isNull(asset.deletedAt)));
  if (!file) return null;
  return { url: await url(file.key), assetId: render.assetId, renderedAt: render.renderedAt, seconds: file.seconds === null ? null : Number(file.seconds) };
}
