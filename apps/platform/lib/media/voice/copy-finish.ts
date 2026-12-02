/*
 * A voice copy came back: keep the vendor's id, link it to its face, and make
 * the first line at once.
 *
 * The first line is not decoration. MiniMax deletes a copy that has not spoken
 * through its TTS within 7 days, so the copy is used the moment it exists.
 * Its key is fixed per voice, so a retried poll never pays for a second line.
 */
import { and, eq } from "drizzle-orm";
import { CLONE_SPEAKER, type MediaJobState } from "@rocketease/media";
import { db } from "@/db";
import type { MediaJob } from "@/db/schema/media";
import { presenter } from "@/db/schema/ugc";
import { voice } from "@/db/schema/voice";
import { log } from "@/lib/log";
import { createMediaJob } from "../jobs";

export const testLine = (label: string) => `Hi, I'm ${label}. Here is what's new this week.`;

export async function finishVoiceCopy(row: MediaJob, state: MediaJobState): Promise<void> {
  const voiceId = (row.spec as { voiceId?: string } | null)?.voiceId;
  const remote = state.result?.voiceId;
  if (!voiceId || !remote) {
    log.error("voice copy finished without a voice", { mediaJobId: row.id });
    return;
  }
  const modelKey = CLONE_SPEAKER[row.modelKey] ?? null;
  const [v] = await db.update(voice).set({ remoteVoiceId: remote, modelKey, updatedAt: new Date() })
    .where(and(eq(voice.id, voiceId), eq(voice.workspaceId, row.workspaceId))).returning();
  if (!v) return;

  if (v.presenterId && modelKey) {
    await db.update(presenter).set({ voiceModelKey: modelKey, vendorVoice: remote, updatedAt: new Date() })
      .where(and(eq(presenter.id, v.presenterId), eq(presenter.workspaceId, row.workspaceId)));
  }
  await sayTestLine(row, v.id, v.label, row.requestedByUserId ?? v.createdByUserId);
}

async function sayTestLine(row: MediaJob, voiceId: string, label: string, userId: string | null) {
  if (!userId) return log.warn("voice copy has no person to bill its first line to", { voiceId });
  const test = await createMediaJob({
    organizationId: row.organizationId,
    workspaceId: row.workspaceId,
    userId,
    spec: { jobKind: "voiceover", prompt: testLine(label), voiceId },
    idempotencyKey: `voice_test_${voiceId}`,
  });
  if ("error" in test) return log.warn("voice copy's first line was refused", { voiceId, reason: test.error });
  await db.update(voice).set({ testJobId: test.mediaJobId, updatedAt: new Date() }).where(eq(voice.id, voiceId));
}
