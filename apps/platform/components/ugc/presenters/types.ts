import type { LibraryPick, PresenterCard } from "../types";
import type { VoiceOption } from "@/lib/ugc/voices";

export type PendingPortrait = { jobId: string; assetId: string | null; state: "making" | "ready" | "failed"; url: string | null; error: string | null };

export type PresentersData = {
  workspaceId: string;
  isOwner: boolean;
  presenters: PresenterCard[];
  retired: { id: string; label: string; reason: string | null }[];
  pending: PendingPortrait[];
  library: LibraryPick[];
  voices: VoiceOption[];
  canPortrait: boolean;
};
