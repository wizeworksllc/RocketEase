/*
 * Turning reference asset ids into the bytes a vendor call needs.
 *
 * Deliberately NOT done when the job is created. `media_job.spec` is stored
 * verbatim as jsonb and is meant to stay replayable and diffable; a PNG encoded
 * into it would bloat every row and make the audit trail unreadable. So the
 * spec carries `{ assetId, role }` and the bytes are fetched here, once, just
 * before the model is called.
 *
 * Both start paths go through this — the worker for queued jobs and the inline
 * runner for synchronous ones — because two copies would drift on exactly the
 * thing that matters: the workspace check.
 */
import { and, eq, inArray, isNull } from "drizzle-orm";
import type { GenerationSpec, ModelDescriptor, ReferenceInput } from "@rocketease/media";
import { referenceCapacity } from "@rocketease/media";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { getObjectBuffer } from "@/lib/storage";
// load.ts, NOT store.ts: store is server-only and this runs in the worker.
import { loadBrandKit } from "@/lib/brand/load";
import { fitForInline } from "./reference-fit";
import { SAMPLE_MIME, toSampleMp3 } from "./voice/sample";

/** The size the model wants for this aspect, or null when it declares none. */
export function targetSize(model: ModelDescriptor, aspect: string | undefined): { width: number; height: number } | null {
  const aspects = model.io.outputs.aspects ?? [];
  const resolutions = model.io.outputs.resolutions ?? [];
  const i = aspects.indexOf(aspect ?? aspects[0]);
  const chosen = resolutions[i === -1 ? 0 : i];
  const m = /^(\d+)x(\d+)$/.exec(chosen ?? "");
  return m ? { width: Number(m[1]), height: Number(m[2]) } : null;
}

/**
 * Attach bytes to every reference the model can actually take.
 *
 * Never throws: a reference that cannot be loaded is DROPPED, because a missing
 * packshot should degrade the shot rather than fail a job the customer is about
 * to be charged for either way. A presenter model refuses on its own when its
 * portrait or its speech is missing, before anything is sent.
 */
export async function hydrateReferences(spec: GenerationSpec, model: ModelDescriptor, workspaceId: string): Promise<GenerationSpec> {
  const wanted = spec.references ?? [];
  const capacity = referenceCapacity(model.io);
  if (wanted.length === 0 || capacity.images + capacity.audio === 0) return spec;

  const rows = await loadRows(workspaceId, wanted.map((r) => r.assetId));
  const pictures = await hydratePictures(wanted.filter((r) => r.role !== "speech"), rows, model, spec.aspect, capacity.images, workspaceId);
  const speech = await hydrateSpeech(wanted.filter((r) => r.role === "speech"), rows, capacity.audio);
  // A voice copy is made from a sample, not lip-synced to it, so it may be converted.
  const ready = model.jobs.includes("voice_clone") ? await Promise.all(speech.map(asSample)) : speech;
  return { ...spec, references: [...pictures, ...ready] };
}

async function asSample(ref: ReferenceInput): Promise<ReferenceInput> {
  return { ...ref, bytes: await toSampleMp3(ref.bytes!), mimeType: SAMPLE_MIME };
}

type Row = { id: string; storageKey: string; mimeType: string; kind: string; uploadStatus: string };

/** Workspace-scoped and NOT deleted: another tenant's id resolves to nothing. */
async function loadRows(workspaceId: string, ids: string[]): Promise<Map<string, Row>> {
  const rows = await db
    .select({ id: asset.id, storageKey: asset.storageKey, mimeType: asset.mimeType, kind: asset.kind, uploadStatus: asset.uploadStatus })
    .from(asset)
    .where(and(inArray(asset.id, ids), eq(asset.workspaceId, workspaceId), isNull(asset.deletedAt)));
  return new Map(rows.map((r) => [r.id, r]));
}

async function hydratePictures(wanted: ReferenceInput[], rows: Map<string, Row>, model: ModelDescriptor, aspect: string | undefined, capacity: number, workspaceId: string) {
  const size = targetSize(model, aspect);
  if (!size || capacity === 0) return [];
  const pad = (await loadBrandKit(workspaceId).catch(() => null))?.visual?.palette?.[0]?.hex;
  const out: ReferenceInput[] = [];
  for (const ref of wanted) {
    if (out.length >= capacity) break;
    const row = rows.get(ref.assetId);
    if (!row || row.kind !== "image" || row.uploadStatus !== "ready") continue;
    const fitted = await loadFitted(row.storageKey, size, pad);
    if (fitted) out.push({ ...ref, ...fitted });
  }
  return out;
}

/** Speech goes as recorded. Re-encoding it would change what the lips follow. */
async function hydrateSpeech(wanted: ReferenceInput[], rows: Map<string, Row>, capacity: number) {
  const out: ReferenceInput[] = [];
  for (const ref of wanted.slice(0, capacity)) {
    const row = rows.get(ref.assetId);
    if (!row || row.kind !== "audio") continue;
    const bytes = await getObjectBuffer(row.storageKey).catch(() => null);
    if (bytes) out.push({ ...ref, bytes: new Uint8Array(bytes), mimeType: row.mimeType || "audio/mpeg" });
  }
  return out;
}

/** Bytes fitted to the model's frame, or null when storage or sharp says no. */
async function loadFitted(storageKey: string, size: { width: number; height: number }, padHex: string | undefined) {
  try {
    const raw = await getObjectBuffer(storageKey);
    const fitted = await fitForInline({ bytes: raw, width: size.width, height: size.height, padHex });
    return { bytes: new Uint8Array(fitted.bytes), mimeType: fitted.mimeType };
  } catch {
    return null;
  }
}
