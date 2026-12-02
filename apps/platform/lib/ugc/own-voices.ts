/*
 * This workspace's own voices: copies that are made and whose consent is live
 * now. A copy still being made, withdrawn or past its release is not offered.
 */
import "server-only";
import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { voice } from "@/db/schema/voice";
import { lineView } from "@/lib/media/voice/copy-view";
import { decideConsent } from "@/lib/media/voice/policy";

export type OwnVoice = { voiceId: string; label: string; modelKey: string; vendorVoice: string; presenterId: string | null; sampleUrl: string | null };

export async function ownVoices(workspaceId: string, now = new Date()): Promise<OwnVoice[]> {
  const rows = await db.select().from(voice).where(and(eq(voice.workspaceId, workspaceId), eq(voice.kind, "cloned"), isNotNull(voice.remoteVoiceId), isNotNull(voice.modelKey)));
  const live = rows.filter((r) => decideConsent(r, "organic", now).allowed);
  return Promise.all(live.map(async (r) => {
    const test = r.testJobId ? await lineView(workspaceId, r.testJobId) : null;
    return { voiceId: r.id, label: r.label, modelKey: r.modelKey!, vendorVoice: r.remoteVoiceId!, presenterId: r.presenterId, sampleUrl: test?.state === "done" ? test.url : null };
  }));
}

/** Just the pairs, for checking a choice. */
export const ownVoicePairs = async (workspaceId: string) => (await ownVoices(workspaceId)).map(({ modelKey, vendorVoice }) => ({ modelKey, vendorVoice }));
