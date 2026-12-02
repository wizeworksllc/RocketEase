/*
 * The `music_mix` render (media worker): licensed track + the post's video →
 * a derived video in the library, then the row says ready or failed in words a
 * person can act on. A rate limit is thrown so the queue retries; everything
 * else is recorded once, because retrying a missing key or a bad file changes nothing.
 */
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { musicMix } from "@/db/schema/music";
import { recordAiUsage } from "@/lib/ai/usage/record";
import { probeBuffer } from "@/lib/media/probe";
import { writeDerivedAsset } from "@/lib/media/render-store";
import { mergeRights } from "@/lib/media/rights-merge";
import { getObjectBuffer } from "@/lib/storage";
import { licensedFile } from "./cache";
import { musicCredits } from "./credits";
import { catalogFor } from "./index";
import { mixMusic } from "./mix";
import { MusicError, musicErrorText } from "./types";

type Log = { info: (m: string, f?: Record<string, unknown>) => void; warn: (m: string, f?: Record<string, unknown>) => void };

const fail = (id: string, error: string) => db.update(musicMix).set({ state: "failed", error, updatedAt: new Date() }).where(eq(musicMix.id, id));

export async function runMusicMix(mixId: string, log: Log): Promise<void> {
  const [mix] = await db.select().from(musicMix).where(eq(musicMix.id, mixId));
  if (!mix || mix.state !== "queued") return;
  const [video] = await db.select().from(asset).where(eq(asset.id, mix.videoAssetId));
  if (!video || video.deletedAt) return void (await fail(mix.id, "The video was removed from the library."));
  const catalog = catalogFor(mix.choice.catalog);
  if (!catalog) return void (await fail(mix.id, "The music library isn't set up on this server."));

  let track: Awaited<ReturnType<typeof licensedFile>>;
  let title: string;
  try {
    track = await licensedFile(catalog, mix.choice.trackId, mix.organizationId);
    title = (await catalog.tracks([mix.choice.trackId]))[0]?.title ?? mix.choice.trackId;
  } catch (e) {
    if (e instanceof MusicError && e.category === "rate_limit") throw e;
    log.warn("music file unavailable", { mixId, error: e instanceof Error ? e.message : String(e) });
    return void (await fail(mix.id, musicErrorText(e)));
  }

  const bytes = await getObjectBuffer(video.storageKey);
  const { probe } = await probeBuffer(bytes, video.fileName);
  const seconds = probe.durationSeconds ?? video.durationSeconds;
  if (!seconds) return void (await fail(mix.id, "The video's length couldn't be read, so the music can't be fitted to it."));

  const out = await mixMusic({ video: bytes, videoSeconds: seconds, videoHasAudio: probe.hasAudio, music: track.bytes, musicFileName: track.fileName, ...mix.choice });
  if (!out.ok) return void (await fail(mix.id, out.reason));

  const trackRights = { rightsScope: "both" as const, rightsExpiresAt: null, licenseSource: "stock" as const, platformClearance: {} };
  const outputAssetId = await writeDerivedAsset({
    actor: { organizationId: mix.organizationId, workspaceId: mix.workspaceId, userId: null },
    base: video,
    bytes: out.bytes,
    mimeType: "video/mp4",
    kind: "video",
    width: video.width,
    height: video.height,
    durationSeconds: Math.round(seconds),
    fileName: video.fileName.replace(/\.[^.]+$/, "") + " (with music).mp4",
    altText: video.altText,
    action: "music mixed in",
    extraChain: [`music: ${title} (${catalog.label})`],
    rights: mergeRights([video, trackRights]),
  });
  await db.update(musicMix).set({ state: "ready", outputAssetId, error: null, updatedAt: new Date() }).where(eq(musicMix.id, mix.id));
  const credits = musicCredits();
  if (credits === null) log.warn("music is unpriced; set music-track in AI_MEDIA_CREDIT_RATES_JSON", { mixId });
  else await recordAiUsage({ organizationId: mix.organizationId, workspaceId: mix.workspaceId, kind: "music", model: `${catalog.key}-track`, inputTokens: 0, outputTokens: 0, credits, costUsd: null, requestId: mix.id });
  log.info("music mixed", { mixId, outputAssetId, credits });
}
