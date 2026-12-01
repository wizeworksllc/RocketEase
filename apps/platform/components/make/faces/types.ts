import type { FaceCard } from "../talking/types";
import type { VoiceOption } from "@/lib/ugc/voices";

export type PendingPortrait = { jobId: string; assetId: string | null; state: "making" | "ready" | "failed"; url: string | null; error: string | null };

export type PresentersData = {
  workspaceId: string;
  isOwner: boolean;
  faces: FaceCard[];
  retired: { id: string; label: string; reason: string | null }[];
  pending: PendingPortrait[];
  voices: VoiceOption[];
  canPortrait: boolean;
};
