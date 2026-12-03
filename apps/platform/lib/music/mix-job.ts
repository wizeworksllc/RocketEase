/*
 * The `music_mix` render (media worker): licensed track + the post's video (or a
 * video made from its photos, lib/music/slideshow.ts) → a derived video in the
 * library, then the row says ready or failed in words a person can act on. A rate
 * limit is thrown so the queue retries; everything else is recorded once, because
 * retrying a missing key or a bad file changes nothing.
 */
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { asset, type Asset } from "@/db/schema/assets";
import { musicMix, type MusicMix } from "@/db/schema/music";
import { recordAiUsage } from "@/lib/ai/usage/record";
import { probeBuffer } from "@/lib/media/probe";
import { writeDerivedAsset } from "@/lib/media/render-store";
import { mergeRights } from "@/lib/media/rights-merge";
import { getObjectBuffer } from "@/lib/storage";
import { licensedFile } from "./cache";
import { musicCredits } from "./credits";
import { catalogFor } from "./index";
import { mixMusic } from "./mix";
import { renderSlideshow, SLIDESHOW } from "./slideshow";
import { MusicError, musicErrorText, type MusicCatalog, type MusicTrack } from "./types";

type Log = { info: (m: string, f?: Record<string, unknown>) => void; warn: (m: string, f?: Record<string, unknown>) => void };
type Source = { bytes: Buffer; seconds: number; hasAudio: boolean; base: Asset; ingredients: Asset[]; width: number | null; height: number | null; fileName: string };

const fail = (id: string, error: string) => db.update(musicMix).set({ state: "failed", error, updatedAt: new Date() }).where(eq(musicMix.id, id));

async function videoSource(mix: MusicMix): Promise<Source | string> {
  const [video] = await db.select().from(asset).where(eq(asset.id, mix.videoAssetId!));
  if (!video || video.deletedAt) return "The video was removed from the library.";
  const bytes = await getObjectBuffer(video.storageKey);
  const { probe } = await probeBuffer(bytes, video.fileName);
  const seconds = probe.durationSeconds ?? video.durationSeconds;
  if (!seconds) return "The video's length couldn't be read, so the music can't be fitted to it.";
  return { bytes, seconds, hasAudio: probe.hasAudio, base: video, ingredients: [video], width: video.width, height: video.height, fileName: video.fileName };
}

async function photoSource(mix: MusicMix, track: MusicTrack | undefined): Promise<Source | string> {
  const ids = mix.photoAssetIds ?? [];
  const rows = ids.length ? await db.select().from(asset).where(inArray(asset.id, ids)) : [];
  const photos = ids.map((id) => rows.find((r) => r.id === id)).filter((r): r is Asset => Boolean(r && !r.deletedAt));
  if (photos.length !== ids.length || !photos.length) return "A photo in this post was removed from the library.";
  const files = await Promise.all(photos.map(async (p) => ({ bytes: await getObjectBuffer(p.storageKey), fileName: p.fileName })));
  const slides = await renderSlideshow(files, track?.bpm ?? null);
  if (!slides.ok) return slides.reason;
  return { bytes: slides.bytes, seconds: slides.seconds, hasAudio: false, base: photos[0], ingredients: photos, width: SLIDESHOW.width, height: SLIDESHOW.height, fileName: "Photos" };
}

async function trackFor(catalog: MusicCatalog, mix: MusicMix) {
  const file = await licensedFile(catalog, mix.choice.trackId, mix.organizationId);
  const [meta] = await catalog.tracks([mix.choice.trackId]);
  return { file, meta };
}

export async function runMusicMix(mixId: string, log: Log): Promise<void> {
  const [mix] = await db.select().from(musicMix).where(eq(musicMix.id, mixId));
  if (!mix || mix.state !== "queued") return;
  const catalog = catalogFor(mix.choice.catalog);
  if (!catalog) return void (await fail(mix.id, "The music library isn't set up on this server."));

  let track: Awaited<ReturnType<typeof trackFor>>;
  try {
    track = await trackFor(catalog, mix);
  } catch (e) {
    if (e instanceof MusicError && e.category === "rate_limit") throw e;
    log.warn("music file unavailable", { mixId, error: e instanceof Error ? e.message : String(e) });
    return void (await fail(mix.id, musicErrorText(e)));
  }

  const source = mix.videoAssetId ? await videoSource(mix) : await photoSource(mix, track.meta);
  if (typeof source === "string") return void (await fail(mix.id, source));
  const out = await mixMusic({ video: source.bytes, videoSeconds: source.seconds, videoHasAudio: source.hasAudio, music: track.file.bytes, musicFileName: track.file.fileName, ...mix.choice });
  if (!out.ok) return void (await fail(mix.id, out.reason));

  const outputAssetId = await saveMix(mix, source, out.bytes, `music: ${track.meta?.title ?? mix.choice.trackId} (${catalog.label})`);
  await db.update(musicMix).set({ state: "ready", outputAssetId, error: null, updatedAt: new Date() }).where(eq(musicMix.id, mix.id));
  const credits = musicCredits();
  if (credits === null) log.warn("music is unpriced; set music-track in AI_MEDIA_CREDIT_RATES_JSON", { mixId });
  else await recordAiUsage({ organizationId: mix.organizationId, workspaceId: mix.workspaceId, kind: "music", model: `${catalog.key}-track`, inputTokens: 0, outputTokens: 0, credits, costUsd: null, requestId: mix.id });
  log.info("music mixed", { mixId, outputAssetId, credits, fromPhotos: !mix.videoAssetId });
}

/** The mixed file joins the library; its rights are the narrowest of every photo or video and the track. */
function saveMix(mix: MusicMix, source: Source, bytes: Buffer, chain: string) {
  const trackRights = { rightsScope: "both" as const, rightsExpiresAt: null, licenseSource: "stock" as const, platformClearance: {} };
  return writeDerivedAsset({
    actor: { organizationId: mix.organizationId, workspaceId: mix.workspaceId, userId: null },
    base: source.base,
    bytes,
    mimeType: "video/mp4",
    kind: "video",
    width: source.width,
    height: source.height,
    durationSeconds: Math.round(source.seconds),
    fileName: source.fileName.replace(/\.[^.]+$/, "") + " (with music).mp4",
    altText: source.base.altText,
    action: mix.videoAssetId ? "music mixed in" : "photos made into a video with music",
    extraChain: [chain],
    rights: mergeRights([...source.ingredients, trackRights]),
  });
}
