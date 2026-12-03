/*
 * Every take exists: make the cut.
 *
 * 1. Cutaway lines become clips that carry their own spoken line (media.ts).
 * 2. The lines, padded to their shots, become one speech track, transcribed
 *    once so the captions follow what was actually said.
 * 3. The shots become an AdPlan on a draft, and the ordinary assembly renders
 *    it for Reels. The plan editor takes over from there.
 *
 * Rights are the narrowest of every ingredient (rights-merge.ts): a cutaway
 * from an organic-only photo makes an organic-only cut.
 */
import { SPEECH_JOINED } from "./stock-filter";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { buildRegistry } from "@rocketease/media";
import { db } from "@/db";
import { asset, type Asset } from "@/db/schema/assets";
import { contentItem } from "@/db/schema/content";
import { ugcVideo, type UgcLine, type UgcVideo } from "@/db/schema/ugc";
import { loadWorkspaceSettings } from "@/lib/brand/load";
import { assemblePlanVariant } from "@/lib/media/assembly-job";
import { readEndCard, videoEndCard } from "@/lib/media/end-card/settings";
import { upsertCaptionTrack } from "@/lib/media/captions/store";
import { probeBuffer } from "@/lib/media/probe";
import { mergeRights } from "@/lib/media/rights-merge";
import { writeDerivedAsset } from "@/lib/media/render-store";
import { captionsFor } from "@/lib/media/voice/captions";
import { scriptWords, type LineSpan } from "./caption-words";
import { getObjectBuffer } from "@/lib/storage";
import { joinSpeech, makeCutaway, type Piece } from "./media";
import { sameRun, stillRunning, type RunToken } from "./run";
import { buildUgcPlan, type CutShot } from "./plan";

export type Take = { line: UgcLine; voiceAssetId: string; clipAssetId: string | null };
type Measured = Take & { voiceMs: number };

/** Exact milliseconds from the bytes. The asset row keeps whole seconds only. */
export async function speechMs(workspaceId: string, assetId: string): Promise<number | null> {
  const [row] = await db.select({ key: asset.storageKey, name: asset.fileName }).from(asset).where(and(eq(asset.id, assetId), eq(asset.workspaceId, workspaceId), isNull(asset.deletedAt)));
  if (!row) return null;
  const bytes = await getObjectBuffer(row.key).catch(() => null);
  if (!bytes) return null;
  const seconds = (await probeBuffer(bytes, row.name)).probe.durationSeconds;
  return seconds && seconds > 0 ? Math.round(seconds * 1000) : null;
}

const FRAME = { width: 1080, height: 1920 };
const REELS = "meta_reels_9x16";
const ext = (a: Asset) => /\.[a-z0-9]{2,5}$/i.exec(a.fileName)?.[0]?.toLowerCase() ?? (a.kind === "image" ? ".png" : ".mp4");

type Ctx = { video: UgcVideo; assets: Map<string, Asset>; actor: { organizationId: string; workspaceId: string; userId: string | null } };

export async function finishUgc(video: UgcVideo, found: Take[], token: RunToken): Promise<{ ok: true } | { error: string }> {
  const takes: Measured[] = [];
  for (const [i, t] of found.entries()) {
    const voiceMs = await speechMs(video.workspaceId, t.voiceAssetId);
    if (voiceMs === null) return { error: `Line ${i + 1}'s voice could not be read back.` };
    takes.push({ ...t, voiceMs });
  }
  const ids = takes.flatMap((t) => [t.voiceAssetId, t.clipAssetId ?? t.line.cutawayAssetId].filter((x): x is string => Boolean(x)));
  const rows = await db.select().from(asset).where(and(eq(asset.workspaceId, video.workspaceId), inArray(asset.id, ids), isNull(asset.deletedAt)));
  const ctx: Ctx = { video, assets: new Map(rows.map((r) => [r.id, r])), actor: { organizationId: video.organizationId, workspaceId: video.workspaceId, userId: video.renderedByUserId ?? video.createdByUserId } };

  const shots: CutShot[] = [];
  for (const take of takes) {
    const shot = take.clipAssetId ? await onCamera(ctx, take) : await cutaway(ctx, take);
    if ("error" in shot) return shot;
    shots.push(shot);
  }
  const speech = await speechTrack(ctx, takes, shots);
  if ("error" in speech) return speech;
  // Minutes of ffmpeg later: a Stop or a newer press means this cut is not wanted.
  if (!(await stillRunning(token))) return { ok: true };
  const contentItemId = await savePlan(ctx, shots, speech);

  const cut = await assemblePlanVariant({ contentItemId, placement: REELS, variantId: "base" });
  if ("error" in cut) return { error: `The cut could not be put together: ${cut.error}` };
  await db.update(ugcVideo).set({ state: "ready", error: null, contentItemId, updatedAt: new Date() }).where(sameRun(token));
  return { ok: true };
}

/** The clip's own length decides the shot, so its lips and its sound stay one thing. */
async function onCamera(ctx: Ctx, take: Measured): Promise<CutShot | { error: string }> {
  const clip = ctx.assets.get(take.clipAssetId!);
  if (!clip) return { error: "An on-camera clip is missing from the library." };
  const bytes = await getObjectBuffer(clip.storageKey).catch(() => null);
  const seconds = bytes ? (await probeBuffer(bytes, clip.fileName)).probe.durationSeconds : null;
  return { lineId: take.line.id, text: take.line.text, assetId: clip.id, ms: seconds ? Math.round(seconds * 1000) : take.voiceMs, onCamera: true };
}

async function cutaway(ctx: Ctx, take: Measured): Promise<CutShot | { error: string }> {
  const visual = ctx.assets.get(take.line.cutawayAssetId ?? "");
  const voice = ctx.assets.get(take.voiceAssetId);
  if (!visual || (visual.kind !== "image" && visual.kind !== "video")) return { error: `The picture for “${take.line.text.slice(0, 40)}” is no longer in the library.` };
  if (!voice) return { error: "A spoken line is missing from the library." };

  const [vb, ab] = await Promise.all([getObjectBuffer(visual.storageKey), getObjectBuffer(voice.storageKey)]);
  const made = await makeCutaway(visual.kind, { bytes: vb, extension: ext(visual) }, { bytes: ab, extension: ext(voice) }, take.voiceMs, FRAME);
  if (!made.ok) return { error: made.reason };

  const assetId = await writeDerivedAsset({
    actor: ctx.actor,
    base: visual,
    rights: mergeRights([visual, voice]),
    bytes: made.bytes,
    mimeType: "video/mp4",
    kind: "video",
    ...FRAME,
    durationSeconds: Math.round(take.voiceMs / 1000),
    fileName: `ugc-cutaway-${take.line.id}.mp4`,
    altText: take.line.text,
    action: "cutaway with a spoken line",
  });
  return { lineId: take.line.id, text: take.line.text, assetId, ms: take.voiceMs, onCamera: false };
}

/** Where each line sits on the joined track: shots are padded end to end. */
function spansOf(shots: CutShot[]): LineSpan[] {
  let at = 0;
  return shots.map((s) => ({ id: s.lineId, text: s.text, startMs: at, endMs: (at += s.ms) }));
}

/** One track, timed to the picture, transcribed for captions. Captions degrade; they never block. */
type Speech = { assetId: string; language: string };

async function speechTrack(ctx: Ctx, takes: Measured[], shots: CutShot[]): Promise<Speech | { error: string }> {
  const voices = takes.map((t) => ctx.assets.get(t.voiceAssetId)).filter((a): a is Asset => Boolean(a));
  if (voices.length !== takes.length) return { error: "A spoken line is missing from the library." };
  const pieces: Piece[] = await Promise.all(voices.map(async (v) => ({ bytes: await getObjectBuffer(v.storageKey), extension: ext(v) })));
  const joined = await joinSpeech(pieces, shots.map((s) => s.ms));
  if (!joined.ok) return { error: joined.reason };

  const assetId = await writeDerivedAsset({
    actor: ctx.actor,
    base: voices[0],
    rights: mergeRights(voices),
    bytes: joined.bytes,
    mimeType: "audio/mpeg",
    kind: "audio",
    durationSeconds: Math.round(shots.reduce((n, s) => n + s.ms, 0) / 1000),
    fileName: `ugc-speech-${ctx.video.id}.mp3`,
    altText: takes.map((t) => t.line.text).join(" "),
    action: SPEECH_JOINED,
  });

  const caption = await captionsFor({ bytes: joined.bytes, mimeType: "audio/mpeg", source: FRAME, registry: buildRegistry(), workspaceId: ctx.video.workspaceId });
  if (caption) {
    const words = scriptWords(caption.words, spansOf(shots));
    await upsertCaptionTrack({ ...ctx.actor, assetId, language: caption.language, source: "generated", words, text: words.map((w) => w.text).join(" ") });
  }
  // The plan reads the track back by language, so it takes the transcriber's word for it.
  return { assetId, language: caption?.language ?? "en" };
}

/**
 * A fresh plan each time: an edited script is a different cut, and old renders
 * would lie. Only a DRAFT is rewritten; once scheduled or published, the post
 * keeps its cut and the new one gets its own draft.
 */
async function savePlan(ctx: Ctx, shots: CutShot[], speech: Speech): Promise<string> {
  const v = ctx.video;
  const endCard = videoEndCard(v.endCard, readEndCard(await loadWorkspaceSettings(v.workspaceId), null));
  const plan = buildUgcPlan({ title: v.title, shots, captionSourceAssetId: speech.assetId, language: speech.language, captions: v.captions, endCard });
  const text = v.lines.map((l) => l.text.trim()).join(" ");
  if (v.contentItemId) {
    const [kept] = await db.update(contentItem).set({ adPlan: plan, updatedAt: new Date() }).where(and(eq(contentItem.id, v.contentItemId), eq(contentItem.workspaceId, v.workspaceId), eq(contentItem.status, "draft"), isNull(contentItem.deletedAt))).returning({ id: contentItem.id });
    if (kept) return kept.id;
  }
  const owner = ctx.actor.userId!;
  const [row] = await db
    .insert(contentItem)
    .values({ organizationId: v.organizationId, workspaceId: v.workspaceId, title: v.title, sharedText: text, adPlan: plan, ownerUserId: owner, createdByUserId: owner })
    .returning({ id: contentItem.id });
  return row.id;
}
