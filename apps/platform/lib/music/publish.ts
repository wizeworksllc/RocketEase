/*
 * Music at publish time, as lib/music/plan.ts decides it for this network. A mix
 * swaps the variant's video (or its photos) for the mixed file; a mix still
 * rendering makes the publish WAIT (not fail), and a failed mix fails the publish
 * in words — a post never goes out silently without the music it was given.
 * Network-added music travels to the adapter as `networkMusic`.
 */
import { and, eq, inArray } from "drizzle-orm";
import { isDraft, type NetworkMusic, type PublishFormat, type TikTokPostSettings } from "@rocketease/providers/client";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import type { MusicMix } from "@/db/schema/music";
import { readMusicChoice, type LibraryMusic } from "./choice";
import { catalogFor } from "./index";
import { ensureMix, mixIsStuck } from "./mix-store";
import { planMusic, type MusicTarget } from "./plan";

export type MusicForPublish =
  | { kind: "none" }
  | { kind: "ready"; assetIds: string[]; format: PublishFormat | null; trackId: string; catalog: string }
  | { kind: "network"; networkMusic: NetworkMusic }
  | { kind: "wait" }
  | { kind: "failed"; reason: string };

type Owner = { organizationId: string; workspaceId: string };
export type PublishTarget = Omit<MusicTarget, "hasVideo" | "photoCount">;

/** The target for one variant on its channel. */
export const musicTarget = (ch: { network: string; capabilities: { formats: PublishFormat[] } }, v: { format: PublishFormat; settings: Record<string, unknown> }): PublishTarget => ({
  network: ch.network,
  format: v.format,
  formats: ch.capabilities.formats,
  draft: isDraft(v.settings as TikTokPostSettings),
});

export async function musicForPublish(owner: Owner, settings: Record<string, unknown>, assetIds: string[], target: PublishTarget): Promise<MusicForPublish> {
  const choice = readMusicChoice(settings);
  if (!choice || !assetIds.length) return { kind: "none" };
  const rows = await db.select({ id: asset.id, kind: asset.kind }).from(asset).where(and(inArray(asset.id, assetIds), inArray(asset.kind, ["video", "image"])));
  const videoId = assetIds.find((id) => rows.some((r) => r.id === id && r.kind === "video"));
  const photoIds = assetIds.filter((id) => rows.some((r) => r.id === id && r.kind === "image"));
  const plan = planMusic(choice, { ...target, hasVideo: Boolean(videoId), photoCount: photoIds.length });
  if (plan.kind === "none") return { kind: "none" };
  if (plan.kind === "network_auto") return { kind: "network", networkMusic: { kind: "auto" } };
  if (plan.kind === "network_sound" && choice.kind === "network_sound") return { kind: "network", networkMusic: { kind: "sound", soundId: choice.soundId, musicVolume: choice.musicVolume, videoVolume: choice.videoVolume } };
  if (choice.kind !== "library") return { kind: "none" };
  if (plan.kind === "mix_video" && videoId) {
    const mix = await ensureMix(owner, { videoAssetId: videoId }, choice);
    return readyOrWait(mix, choice, (out) => assetIds.map((id) => (id === videoId ? out : id)), null);
  }
  if (plan.kind === "mix_photos") {
    const mix = await ensureMix(owner, { photoAssetIds: photoIds }, choice);
    return readyOrWait(mix, choice, (out) => [out, ...assetIds.filter((id) => !photoIds.includes(id))], plan.format);
  }
  return { kind: "none" };
}

async function readyOrWait(mix: MusicMix, choice: LibraryMusic, swap: (out: string) => string[], format: PublishFormat | null): Promise<MusicForPublish> {
  if (mix.state === "failed") return { kind: "failed", reason: mix.error ?? "The music could not be mixed in." };
  if (mix.state !== "ready" || !mix.outputAssetId) return mixIsStuck(mix) ? { kind: "failed", reason: "Mixing the music took too long. Try scheduling again." } : { kind: "wait" };
  // The mixed file goes through asset.process (probe, scan) like an upload; publish waits for it.
  const [file] = await db.select({ status: asset.uploadStatus, scan: asset.scanStatus }).from(asset).where(eq(asset.id, mix.outputAssetId));
  if (!file) return { kind: "failed", reason: "The mixed video was removed from the library." };
  if (file.status === "failed" || file.scan === "infected" || file.scan === "error") return { kind: "failed", reason: "The mixed video didn't pass processing." };
  if (file.status !== "ready" || file.scan !== "clean") return mixIsStuck({ state: "queued", createdAt: mix.createdAt }) ? { kind: "failed", reason: "Mixing the music took too long. Try scheduling again." } : { kind: "wait" };
  return { kind: "ready", assetIds: swap(mix.outputAssetId), format, trackId: choice.trackId, catalog: choice.catalog };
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
export async function prepareMusic(owner: Owner, variants: { settings: Record<string, unknown>; assetIds: string[]; target: PublishTarget | null }[]): Promise<void> {
  for (const v of variants) if (v.target) await musicForPublish(owner, v.settings, v.assetIds, v.target).catch(() => undefined);
}
