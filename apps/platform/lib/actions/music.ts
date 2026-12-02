"use server";

/*
 * The music picker's server side. Every call checks the beta grant here — the
 * free Epidemic tier cannot go live, so music stays invite-only until a paid plan.
 * Search and metadata are free; a preview is charged once per track per day
 * (lib/music/cache.ts), and nothing here downloads.
 */
import { z } from "zod";
import { hasFeature } from "@/lib/features";
import { cachedPreview } from "@/lib/music/cache";
import { musicCatalog, musicErrorText, type MusicCatalog, type MusicMood, type MusicTrack } from "@/lib/music";
import { hasCapability, requireWorkspace } from "@/lib/session";

const NO_ACCESS = "Music isn't available for this organization yet.";

async function catalogFor(workspaceId: string): Promise<{ catalog: MusicCatalog; organizationId: string } | { error: string }> {
  const ctx = await requireWorkspace(workspaceId);
  if (!hasCapability(ctx.workspace, "content.create")) return { error: "You can't edit posts in this workspace." };
  if (!(await hasFeature(ctx.workspace.organizationId, "music.library"))) return { error: NO_ACCESS };
  const catalog = musicCatalog();
  return catalog ? { catalog, organizationId: ctx.workspace.organizationId } : { error: "The music library isn't set up on this server." };
}

const searchSchema = z.object({
  workspaceId: z.string().min(1),
  term: z.string().trim().max(200).optional(),
  moodId: z.string().trim().max(80).optional(),
  instrumental: z.boolean().optional(),
  offset: z.number().int().min(0).max(5000).optional(),
  withMoods: z.boolean().optional(),
});

export type MusicSearchResult = { tracks: MusicTrack[]; nextOffset: number | null; moods?: MusicMood[] } | { error: string };

export async function searchMusic(input: z.input<typeof searchSchema>): Promise<MusicSearchResult> {
  const parsed = searchSchema.safeParse(input);
  if (!parsed.success) return { error: "That search couldn't be read." };
  const c = await catalogFor(parsed.data.workspaceId);
  if ("error" in c) return { error: c.error };
  try {
    const { term, moodId, instrumental, offset } = parsed.data;
    const [page, moods] = await Promise.all([c.catalog.search({ term, moodId, instrumental, offset, limit: 30 }), parsed.data.withMoods ? c.catalog.moods() : Promise.resolve(undefined)]);
    return { ...page, moods };
  } catch (e) {
    return { error: musicErrorText(e) };
  }
}

const trackSchema = z.object({ workspaceId: z.string().min(1), trackId: z.string().trim().min(1).max(120) });

export async function previewMusic(input: z.input<typeof trackSchema>): Promise<{ url: string } | { error: string }> {
  const parsed = trackSchema.safeParse(input);
  if (!parsed.success) return { error: "That track couldn't be read." };
  const c = await catalogFor(parsed.data.workspaceId);
  if ("error" in c) return { error: c.error };
  try {
    return { url: await cachedPreview(c.catalog, parsed.data.trackId, c.organizationId) };
  } catch (e) {
    return { error: musicErrorText(e) };
  }
}

const detailSchema = trackSchema.extend({ videoSeconds: z.number().min(0).max(3600).nullable() });

export type MusicDetail = { track: MusicTrack; catalog: string; waveform: number[] | null; bestStartMs: number | null } | { error: string };

/** What the Music box shows for a chosen track: its shape, and where its best part starts for this video's length. */
export async function musicDetail(input: z.input<typeof detailSchema>): Promise<MusicDetail> {
  const parsed = detailSchema.safeParse(input);
  if (!parsed.success) return { error: "That track couldn't be read." };
  const c = await catalogFor(parsed.data.workspaceId);
  if ("error" in c) return { error: c.error };
  try {
    const { trackId, videoSeconds } = parsed.data;
    const [track] = await c.catalog.tracks([trackId]);
    if (!track) return { error: "That track is no longer in the library." };
    const [waveform, best] = await Promise.all([
      c.catalog.waveform(trackId, 72).catch(() => null),
      videoSeconds && videoSeconds >= 5 && videoSeconds < track.lengthSeconds ? c.catalog.highlight(trackId, videoSeconds).catch(() => null) : Promise.resolve(null),
    ]);
    return { track, catalog: c.catalog.key, waveform, bestStartMs: best?.startMs ?? null };
  } catch (e) {
    return { error: musicErrorText(e) };
  }
}
