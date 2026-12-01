/*
 * Portraits for presenters, and the one test that keeps "synthetic" honest.
 *
 * A presenter may be called synthetic only when its portrait is a picture WE
 * generated from words alone: a scene still with no reference images. Anything
 * else (an upload, an edit of somebody's photo) could be a real person, so it
 * is a likeness and needs the consent record.
 */
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { mediaJob } from "@/db/schema/media";

export const PORTRAIT_KEY_PREFIX = "presenter_portrait_";

/** What lip-sync needs: a face square to camera, mouth closed, nothing covering it. */
export function portraitPrompt(look: string): string {
  return [
    `Vertical phone-camera photo of ${look.trim()}.`,
    "Head and shoulders, centred, looking straight into the lens, mouth closed, relaxed natural expression.",
    "Soft natural light, realistic skin texture, sharp focus on the face, nothing covering the mouth or eyes.",
    "An ordinary real-life setting, slightly out of focus. No text, no logos, no watermark.",
  ].join(" ");
}

export type PortraitOrigin = { generated: true } | { generated: false; why: string };

export async function portraitOrigin(workspaceId: string, assetId: string): Promise<PortraitOrigin> {
  const [row] = await db
    .select({ kind: asset.kind, jobKind: mediaJob.jobKind, spec: mediaJob.spec })
    .from(asset)
    .leftJoin(mediaJob, eq(mediaJob.id, asset.mediaJobId))
    .where(and(eq(asset.id, assetId), eq(asset.workspaceId, workspaceId)));
  if (!row) return { generated: false, why: "That picture isn't in this workspace's library." };
  if (row.kind !== "image") return { generated: false, why: "A presenter needs a still picture." };
  if (row.jobKind !== "scene_still") return { generated: false, why: "This picture wasn't generated here from a description, so it may show a real person." };
  const refs = (row.spec as { references?: unknown[] } | null)?.references ?? [];
  if (refs.length > 0) return { generated: false, why: "This picture was generated from reference images, so it may show a real person." };
  return { generated: true };
}
