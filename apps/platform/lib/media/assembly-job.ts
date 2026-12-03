/*
 * Assemble one plan variant for one placement into a video asset.
 *
 * This is 12.2's compositor and 12.3's captions doing their jobs over moving
 * pictures rather than a still: the SAME resolved render spec produces the type
 * overlay, and the SAME safe zone sets the caption margin. A headline cannot
 * land in one place on a still and another on a video, because there is only
 * one piece of code deciding.
 */
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { asset, type Asset } from "@/db/schema/assets";
import { captionTrack } from "@/db/schema/voice";
import { contentItem } from "@/db/schema/content";
import { loadBrandKit } from "@/lib/brand/load";
import { isPlacement, specFor, type Placement } from "@/lib/media/canvas/specs";
import { charsPerLine, toAss } from "@/lib/media/captions/ass";
import { brandCaptionStyle } from "@/lib/media/captions/brand-style";
import { buildCues } from "@/lib/media/captions/cues";
import { fingerprint } from "@/lib/media/compose/fingerprint";
import { endCardClip } from "@/lib/media/end-card/clip";
import { renderOverlayLayer } from "@/lib/media/compose/render";
import { resolveRenderSpec } from "@/lib/media/compose/spec";
import { readPlan } from "@/lib/media/plan/schema";
import { DEFAULT_CAPTION_LOOK, type AdPlan } from "@/lib/media/plan/types";
import { variantById } from "@/lib/media/plan/variants";
import { getObjectBuffer } from "@/lib/storage";
import { describeNarrowing, mergeRights } from "./rights-merge";
import { savePlan, withRender, writeDerivedAsset } from "./render-store";
import { assembleVideo, type ClipBytes } from "./video/assemble";
import { buildAssemblySpec, durationIssues, type AssemblySpec } from "./video/spec";
import { renderFileName } from "./render-name";

export type AssemblyInput = { contentItemId: string; placement: string; variantId: string };
export type AssemblyResult = { assetId: string; notes: string[] } | { error: string };

const extensionOf = (a: Asset) => /\.[a-z0-9]{2,5}$/i.exec(a.fileName)?.[0]?.toLowerCase() ?? ".mp4";

/** Workspace-scoped: a plan is jsonb and can name any asset id at all. */
async function loadAssets(workspaceId: string, ids: string[]): Promise<Map<string, Asset>> {
  if (!ids.length) return new Map();
  const rows = await db
    .select()
    .from(asset)
    .where(and(eq(asset.workspaceId, workspaceId), inArray(asset.id, ids), isNull(asset.deletedAt)));
  return new Map(rows.map((r) => [r.id, r]));
}

const fetchClip = async (a: Asset | undefined): Promise<ClipBytes | undefined> => {
  if (!a) return undefined;
  try {
    return { bytes: await getObjectBuffer(a.storageKey), extension: extensionOf(a) };
  } catch {
    return undefined;
  }
};

type CaptionInput = { workspaceId: string; plan: AdPlan; spec: ReturnType<typeof specFor>; kit: Awaited<ReturnType<typeof loadBrandKit>> };

/** Captions come from whatever is being SAID: the named source, else the voice-over. */
async function captionsFor({ workspaceId, plan, spec, kit }: CaptionInput) {
  const sourceId = plan.captions?.sourceAssetId ?? plan.audio?.voiceoverAssetId;
  if (plan.captions?.burnIn === false || !sourceId) return undefined;
  const language = plan.captions?.language ?? "en";
  const [track] = await db
    .select()
    .from(captionTrack)
    .where(and(eq(captionTrack.assetId, sourceId), eq(captionTrack.workspaceId, workspaceId), eq(captionTrack.language, language)));
  if (!track) return undefined;
  const style = brandCaptionStyle(spec, kit, plan.captions?.look ?? DEFAULT_CAPTION_LOOK);
  const cues = buildCues(track.words, { maxCharsPerLine: charsPerLine(style, spec.width) });
  if (!cues.length) return undefined;
  return toAss({ cues, style, width: spec.width, height: spec.height });
}

type Loaded = { item: typeof contentItem.$inferSelect; plan: AdPlan; variant: NonNullable<ReturnType<typeof variantById>> };

async function loadVariant(input: AssemblyInput): Promise<Loaded | { error: string }> {
  if (!isPlacement(input.placement)) return { error: `Unknown placement “${input.placement}”.` };
  const [item] = await db.select().from(contentItem).where(eq(contentItem.id, input.contentItemId));
  if (!item) return { error: "That draft no longer exists." };
  const plan = readPlan(item.adPlan);
  if (!plan) return { error: "This draft has no ad plan, or the stored plan could not be read." };
  const variant = variantById(plan, input.variantId);
  if (!variant) return { error: `This plan has no variant “${input.variantId}”.` };
  if (variant.inert) return { error: `“${variant.label}” would render the same as the base, because ${variant.inert}.` };
  return { item, plan, variant };
}

/**
 * A cut is only as usable as its most restricted ingredient, on four axes
 * that do not travel together. A voice-over longer than the picture is cut
 * off, and that is said, never silent.
 */
function rightsOf(spec: AssemblySpec, assets: Map<string, Asset>, audio: AdPlan["audio"], notes: string[]) {
  const voiceover = audio?.voiceoverAssetId ? assets.get(audio.voiceoverAssetId) : undefined;
  const music = audio?.musicAssetId ? assets.get(audio.musicAssetId) : undefined;
  const ingredients = [...spec.shots.map((s) => assets.get(s.assetId)), voiceover, music].filter((a): a is Asset => Boolean(a));
  const rights = mergeRights(ingredients);
  const narrowingNote = describeNarrowing(rights, ingredients);
  if (narrowingNote) notes.push(narrowingNote);
  const voSeconds = voiceover?.durationSeconds;
  if (voSeconds != null && voSeconds * 1000 > spec.totalMs + 250) {
    notes.push(`The voice-over is ${voSeconds}s but this cut is ${(spec.totalMs / 1000).toFixed(1)}s, so the end of it was cut off. Lengthen the shots or shorten the script.`);
  }
  return rights;
}

/** Re-read before writing: the plan may have been edited while ffmpeg ran. */
async function recordRender(itemId: string, render: Omit<Parameters<typeof withRender>[1], "renderedAt">) {
  const [fresh] = await db.select({ adPlan: contentItem.adPlan }).from(contentItem).where(eq(contentItem.id, itemId));
  const current = readPlan(fresh?.adPlan);
  if (current) await savePlan(itemId, withRender(current, { ...render, renderedAt: new Date().toISOString() }));
}

async function clipsFor(spec: AssemblySpec, assets: Map<string, Asset>) {
  const clips: Record<string, ClipBytes> = {};
  for (const shot of spec.shots) {
    const clip = await fetchClip(assets.get(shot.assetId));
    if (clip) clips[shot.assetId] = clip;
  }
  return clips;
}

export async function assemblePlanVariant(input: AssemblyInput): Promise<AssemblyResult> {
  const loaded = await loadVariant(input);
  if ("error" in loaded) return loaded;
  const { item, plan, variant } = loaded;
  const placement = input.placement as Placement;
  const canvas = specFor(placement);
  const kit = await loadBrandKit(item.workspaceId);
  const audio = plan.audio;
  const ids = [...variant.shots.flatMap((s) => (s.assetId ? [s.assetId] : [])), ...(audio?.voiceoverAssetId ? [audio.voiceoverAssetId] : []), ...(audio?.musicAssetId ? [audio.musicAssetId] : [])];
  const assets = await loadAssets(item.workspaceId, ids);

  // Probed durations only. An unprobed clip is unknown, never zero.
  const spec = buildAssemblySpec({ shots: variant.shots, canvasSpec: canvas, audio, sourceMs: (id) => { const s = assets.get(id)?.durationSeconds; return s == null ? null : s * 1000; } });
  const notes = durationIssues(spec, canvas).map((i) => i.message);
  if (!spec.shots.length) return { error: "This plan has no clips attached, so there is nothing to assemble." };

  const renderSpec = resolveRenderSpec({ variant, placement, kit });
  const overlay = renderSpec.texts.length || renderSpec.logos.length ? await renderOverlayLayer(renderSpec) : null;
  const ass = await captionsFor({ workspaceId: item.workspaceId, plan, spec: canvas, kit });
  const endCard = await endCardClip({ workspaceId: item.workspaceId, plan, placement, kit });
  const result = await assembleVideo({ spec, clips: await clipsFor(spec, assets), voiceover: await fetchClip(audio?.voiceoverAssetId ? assets.get(audio.voiceoverAssetId) : undefined), music: await fetchClip(audio?.musicAssetId ? assets.get(audio.musicAssetId) : undefined), overlay: overlay?.bytes, ass, endCard });
  if (!result.ok) return { error: result.reason };

  const assetId = await writeDerivedAsset({
    actor: { organizationId: item.organizationId, workspaceId: item.workspaceId, userId: item.ownerUserId },
    // Lineage points at the opening shot; the rights envelope comes from ALL of them.
    base: assets.get(spec.shots[0].assetId) ?? null,
    rights: rightsOf(spec, assets, audio, notes),
    bytes: result.bytes,
    mimeType: result.mimeType,
    kind: "video",
    width: spec.canvas.width,
    height: spec.canvas.height,
    durationSeconds: Math.round((spec.totalMs + (endCard ? endCard.fadeMs + endCard.holdMs : 0)) / 1000),
    fileName: renderFileName(item.title, placement, variant.id, result.extension),
    altText: renderSpec.texts.map((t) => t.text).join(". ") || null,
    action: `assembled for ${canvas.label}`,
    extraChain: [...(overlay ? ["type composited from the brand kit"] : []), ...(endCard ? ["end card composited from the brand kit"] : [])],
  });
  await recordRender(item.id, { placement, variantId: variant.id, assetId, fingerprint: fingerprint(renderSpec) });
  return { assetId, notes: [...notes, ...result.notes] };
}
