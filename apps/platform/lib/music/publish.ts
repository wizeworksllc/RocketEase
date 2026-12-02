/*
 * Music at publish time. The variant's video is swapped for the mixed one; a mix
 * still rendering makes the publish WAIT (not fail), and a failed mix fails the
 * publish in words — a post never goes out silently without the music it was given.
 */
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { readMusicChoice } from "./choice";
import { catalogFor } from "./index";
import { ensureMix, mixIsStuck } from "./mix-store";

export type MusicForPublish =
  | { kind: "none" }
  | { kind: "ready"; assetIds: string[]; trackId: string; catalog: string }
  | { kind: "wait" }
  | { kind: "failed"; reason: string };

type Owner = { organizationId: string; workspaceId: string };

export async function musicForPublish(owner: Owner, settings: Record<string, unknown>, assetIds: string[]): Promise<MusicForPublish> {
  const choice = readMusicChoice(settings);
  if (!choice || !assetIds.length) return { kind: "none" };
  const videos = await db.select({ id: asset.id }).from(asset).where(and(inArray(asset.id, assetIds), eq(asset.kind, "video")));
  const videoId = assetIds.find((id) => videos.some((v) => v.id === id));
  if (!videoId) return { kind: "none" }; // validation already tells the person music needs a video
  const mix = await ensureMix(owner, videoId, choice);
  if (mix.state === "ready" && mix.outputAssetId) {
    const out = mix.outputAssetId;
    // The mixed file goes through asset.process (probe, scan) like an upload; publish waits for it.
    const [file] = await db.select({ status: asset.uploadStatus, scan: asset.scanStatus }).from(asset).where(eq(asset.id, out));
    if (!file) return { kind: "failed", reason: "The mixed video was removed from the library." };
    if (file.status === "failed" || file.scan === "infected" || file.scan === "error") return { kind: "failed", reason: "The mixed video didn't pass processing." };
    if (file.status !== "ready" || file.scan !== "clean") return mixIsStuck({ state: "queued", createdAt: mix.createdAt }) ? { kind: "failed", reason: "Mixing the music took too long. Try scheduling again." } : { kind: "wait" };
    return { kind: "ready", assetIds: assetIds.map((id) => (id === videoId ? out : id)), trackId: choice.trackId, catalog: choice.catalog };
  }
  if (mix.state === "failed") return { kind: "failed", reason: mix.error ?? "The music could not be mixed into this video." };
  if (mixIsStuck(mix)) return { kind: "failed", reason: "Mixing the music took too long. Try scheduling again." };
  return { kind: "wait" };
}

/**
 * Tell the vendor a track went out. Best effort: a failed report is logged and
 * never undoes a publish. The user key is our workspace id — stable and anonymous.
 */
export async function reportMusicExport(m: Extract<MusicForPublish, { kind: "ready" }>, network: string, workspaceId: string, log: { warn: (msg: string, f?: Record<string, unknown>) => void }) {
  const c = catalogFor(m.catalog);
  if (!c?.reportExport) return;
  try {
    await c.reportExport({ trackIds: [m.trackId], network, userKey: workspaceId });
  } catch (e) {
    log.warn("music export not reported", { trackId: m.trackId, error: e instanceof Error ? e.message : String(e) });
  }
}

/** Start the mixes when a post is scheduled, so publish time finds them ready. Best effort: publish re-checks. */
export async function prepareMusic(owner: Owner, variants: { settings: Record<string, unknown>; assetIds: string[] }[]): Promise<void> {
  for (const v of variants) await musicForPublish(owner, v.settings, v.assetIds).catch(() => undefined);
}
