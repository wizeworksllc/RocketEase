/* Data the UGC screens receive. Plain values only: no keys, no rows. */
import type { UgcBrief, UgcLine, UgcState } from "@/db/schema/ugc";
import type { LineStatus, UgcEstimate } from "@/lib/ugc/status";
import type { VoiceOption } from "@/lib/ugc/voices";

export type PresenterCard = {
  id: string;
  label: string;
  kind: "synthetic" | "likeness";
  portraitUrl: string | null;
  usable: boolean;
  /** Why it can't present, in words a person can act on. Empty when usable. */
  reason: string;
  /** "Real person · consent to 2027-06-01", or "Synthetic". */
  note: string;
  /** The presenter's own voice, picked with them. Null when none was saved. */
  voice: { modelKey: string; vendorVoice: string } | null;
};

export type LibraryPick = { id: string; fileName: string; kind: "image" | "video"; url: string | null };

export type UgcEditorData = {
  workspaceId: string;
  ugcId: string;
  title: string;
  state: UgcState;
  error: string | null;
  lines: UgcLine[];
  presenterId: string | null;
  voiceModelKey: string | null;
  vendorVoice: string | null;
  usage: "organic" | "paid";
  brief: UgcBrief | null;
  presenters: PresenterCard[];
  voices: VoiceOption[];
  library: LibraryPick[];
  statuses: LineStatus[];
  estimate: UgcEstimate;
  /** The finished Reels cut, when there is one. */
  cut: { url: string | null; renderedAt: string } | null;
  contentItemId: string | null;
  /** AI drafting is configured in this deployment. */
  aiReady: boolean;
  /** A presenter model is configured in this deployment. */
  canPerform: boolean;
};
