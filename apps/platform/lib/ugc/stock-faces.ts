/*
 * Ready-made faces: three presenters every workspace can use with no setup.
 *
 * The portraits were generated from words alone (Seedream 5.5 on fal,
 * 2026-11-30, prompts below) and ship in public/faces. They show nobody
 * real, so they are synthetic presenters and need no consent record.
 * Seeding copies each file into the workspace's own storage once, because
 * a performance job reads its portrait as a workspace asset.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { presenter } from "@/db/schema/ugc";
import { writeDerivedAsset, type RenderActor } from "@/lib/media/render-store";

export type StockFace = { key: string; label: string; look: string; voice: string; file: string };

const VOICE_MODEL = "fal-eleven-v4";

export const STOCK_FACES: readonly StockFace[] = [
  { key: "sam", label: "Sam", voice: "Brian", file: "sam.jpg", look: "a friendly man in his early thirties with short dark hair and a plain navy t-shirt, in a bright home office" },
  { key: "maya", label: "Maya", voice: "Sarah", file: "maya.jpg", look: "a warm, confident woman in her late twenties with shoulder-length curly dark hair and a plain cream sweater, in a sunny kitchen" },
  { key: "jordan", label: "Jordan", voice: "Roger", file: "jordan.jpg", look: "a relaxed man in his fifties with short grey hair, light stubble and a denim shirt, in a small tidy workshop" },
];

/** Public URL of a ready-made face, for showing it before it is seeded. */
export const stockFaceUrl = (key: string) => `/faces/${STOCK_FACES.find((f) => f.key === key)?.file ?? ""}`;

async function seedOne(actor: RenderActor, face: StockFace): Promise<void> {
  const bytes = await readFile(join(process.cwd(), "public", "faces", face.file));
  const assetId = await writeDerivedAsset({
    actor,
    base: null,
    bytes,
    mimeType: "image/jpeg",
    kind: "image",
    width: 1080,
    height: 1920,
    fileName: `presenter-${face.key}.jpg`,
    altText: `${face.label}, a ready-made presenter made by AI`,
    action: "ready-made presenter from RocketEase",
  });
  await db.update(asset).set({ generatedByAi: true, generationModel: "Seedream 5.5", rightsNote: "Ready-made RocketEase presenter. Shows no real person." }).where(eq(asset.id, assetId));
  await db
    .insert(presenter)
    .values({ organizationId: actor.organizationId, workspaceId: actor.workspaceId, label: face.label, kind: "synthetic", stockKey: face.key, portraitAssetId: assetId, voiceModelKey: VOICE_MODEL, vendorVoice: face.voice, createdByUserId: actor.userId })
    .onConflictDoNothing();
}

/** Seeds whichever ready-made faces this workspace does not have yet. Safe to call on every visit. */
export async function ensureStockFaces(actor: RenderActor): Promise<void> {
  const have = await db
    .select({ key: presenter.stockKey })
    .from(presenter)
    .where(and(eq(presenter.workspaceId, actor.workspaceId), isNotNull(presenter.stockKey)));
  const missing = STOCK_FACES.filter((f) => !have.some((h) => h.key === f.key));
  for (const face of missing) await seedOne(actor, face);
}
