/*
 * The two charged calls, made at most once per need.
 *
 * A preview URL is good for 24 h and shared by every workspace; a licensed file
 * is downloaded ONCE and kept in our storage. On the free tier a download is
 * 1,000 of 25,000 credits, so a second download of the same track is a bug.
 */
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { musicTrack, musicVendorCall } from "@/db/schema/music";
import { getObjectBuffer, putObject } from "@/lib/storage";
import type { MusicCatalog } from "./types";

/** Re-ask a little before the vendor's expiry, so a page left open still plays. */
const PREVIEW_MARGIN_MS = 10 * 60_000;

const where = (catalog: string, trackId: string) => and(eq(musicTrack.catalog, catalog), eq(musicTrack.trackId, trackId));

async function row(catalog: string, trackId: string) {
  const [r] = await db.select().from(musicTrack).where(where(catalog, trackId));
  return r ?? null;
}

/** Who the call was made for; null when no organization asked (never charged twice either way). */
type Payer = string | null;

async function recordCall(c: MusicCatalog, kind: "preview" | "download", trackId: string, organizationId: Payer) {
  if (!c.credits) return;
  await db.insert(musicVendorCall).values({ catalog: c.key, kind, trackId, credits: c.credits[kind], organizationId });
}

export async function cachedPreview(c: MusicCatalog, trackId: string, organizationId: Payer): Promise<string> {
  const r = await row(c.key, trackId);
  if (r?.previewUrl && r.previewExpiresAt && r.previewExpiresAt.getTime() - PREVIEW_MARGIN_MS > Date.now()) return r.previewUrl;
  const p = await c.preview(trackId);
  await recordCall(c, "preview", trackId, organizationId);
  await db
    .insert(musicTrack)
    .values({ catalog: c.key, trackId, previewUrl: p.url, previewExpiresAt: p.expiresAt })
    .onConflictDoUpdate({ target: [musicTrack.catalog, musicTrack.trackId], set: { previewUrl: p.url, previewExpiresAt: p.expiresAt, updatedAt: new Date() } });
  return p.url;
}

const extFor = (mime: string) => (mime === "audio/wav" ? "wav" : mime === "audio/mpeg" ? "mp3" : "bin");

/** The licensed file's bytes, downloading only when we have never stored it. */
export async function licensedFile(c: MusicCatalog, trackId: string, organizationId: Payer): Promise<{ bytes: Buffer; mimeType: string; fileName: string }> {
  const r = await row(c.key, trackId);
  if (r?.fileKey && r.fileMime) {
    return { bytes: await getObjectBuffer(r.fileKey), mimeType: r.fileMime, fileName: r.fileKey.split("/").pop()! };
  }
  const file = await c.download(trackId);
  await recordCall(c, "download", trackId, organizationId);
  const fileName = `${trackId}.${extFor(file.mimeType)}`;
  const key = `music/${c.key}/${fileName}`;
  await putObject(key, file.bytes, file.mimeType);
  const set = { fileKey: key, fileMime: file.mimeType, fileBytes: file.bytes.byteLength, downloadedAt: new Date(), updatedAt: new Date() };
  await db.insert(musicTrack).values({ catalog: c.key, trackId, ...set }).onConflictDoUpdate({ target: [musicTrack.catalog, musicTrack.trackId], set });
  return { bytes: file.bytes, mimeType: file.mimeType, fileName };
}
