/*
 * The consent a voice copy is made under, gathered BEFORE anything is spent.
 *
 * Two sources, one shape: a real person who is already a face here brings the
 * release on file (it already says "face and voice"); someone new brings a
 * signed release now. Either way the record is complete or there is no copy.
 */
import { and, eq, isNull } from "drizzle-orm";
import { MIN_CLONE_SAMPLE_SECONDS } from "@rocketease/media";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import type { ConsentScope } from "@/db/schema/voice";
import { checkPresenter } from "@/lib/ugc/presenters";

export type CopyConsent = {
  label: string;
  presenterId: string | null;
  consentPersonName: string;
  consentEvidenceAssetId: string;
  expiresAt: Date;
  scope: ConsentScope;
};

export type NewPerson = { person: string; releaseAssetId: string; until: string; scope: ConsentScope };

const inWorkspace = async (workspaceId: string, id: string) => {
  const [row] = await db.select({ id: asset.id, kind: asset.kind, seconds: asset.durationSeconds, status: asset.uploadStatus })
    .from(asset).where(and(eq(asset.id, id), eq(asset.workspaceId, workspaceId), isNull(asset.deletedAt)));
  return row ?? null;
};

/** The consent of a face that is already here. Its release covers face and voice. */
export async function consentFromFace(workspaceId: string, presenterId: string): Promise<CopyConsent | { error: string }> {
  const face = await checkPresenter(workspaceId, presenterId, "organic");
  if ("error" in face) return face;
  const p = face.presenter;
  if (p.kind !== "likeness" || !p.consentPersonName || !p.consentEvidenceAssetId || !p.expiresAt) {
    return { error: "Only a real person with a signed release can have their voice copied." };
  }
  return { label: p.label, presenterId: p.id, consentPersonName: p.consentPersonName, consentEvidenceAssetId: p.consentEvidenceAssetId, expiresAt: p.expiresAt, scope: p.scope };
}

export async function consentFromRelease(workspaceId: string, n: NewPerson, now = new Date()): Promise<CopyConsent | { error: string }> {
  const name = n.person.trim();
  if (!name) return { error: "Write their full name, as it is on the release." };
  const until = new Date(n.until);
  if (Number.isNaN(until.getTime())) return { error: "Pick the date the release ends." };
  if (until <= now) return { error: "That release has already ended." };
  if (!(await inWorkspace(workspaceId, n.releaseAssetId))) return { error: "Upload the signed release first." };
  return { label: name.split(/\s+/)[0], presenterId: null, consentPersonName: name, consentEvidenceAssetId: n.releaseAssetId, expiresAt: until, scope: n.scope };
}

/** The recording: theirs, audio, and long enough when its length is known. */
export async function checkSample(workspaceId: string, sampleAssetId: string): Promise<{ error: string } | null> {
  const row = await inWorkspace(workspaceId, sampleAssetId);
  if (!row) return { error: "Record or upload their voice first." };
  if (row.kind !== "audio") return { error: "The recording must be a sound file." };
  if (row.status === "failed") return { error: "That recording couldn't be read. Record it again." };
  if (row.seconds !== null && row.seconds < MIN_CLONE_SAMPLE_SECONDS) {
    return { error: `The recording is ${row.seconds} seconds. It needs at least ${MIN_CLONE_SAMPLE_SECONDS}.` };
  }
  return null;
}
