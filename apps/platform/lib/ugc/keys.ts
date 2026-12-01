/*
 * Idempotency keys for a UGC video's takes. Server-only: node:crypto.
 *
 * A key is derived from what the take IS, so pressing "Make video" again finds
 * the takes already paid for and spends only on what changed.
 */
import { createHash } from "node:crypto";
import type { Presenter } from "@/db/schema/ugc";

const digest = (parts: string[]) => createHash("sha256").update(parts.join("\u0000")).digest("hex").slice(0, 32);

export type VoiceChoice = { modelKey: string; vendorVoice: string };

/** Same video, same words, same voice: same key, so a retry finds the first take. */
export const voiceKey = (ugcId: string, text: string, v: VoiceChoice) => `ugc_vo_${digest([ugcId, v.modelKey, v.vendorVoice, text.trim()])}`;

/** Keyed on the voice ASSET, so a re-voiced line is re-performed and nothing else. */
export const performKey = (ugcId: string, voiceAssetId: string, p: Pick<Presenter, "id" | "portraitAssetId" | "direction">) =>
  `ugc_pf_${digest([ugcId, voiceAssetId, p.id, p.portraitAssetId, p.direction ?? ""])}`;
