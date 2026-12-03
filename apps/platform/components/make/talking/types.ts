/* Data the "Person talking" screens receive. Plain values only: no keys, no rows. */
import type { UgcBrief, UgcCaptions, UgcEndCard, UgcLine, UgcState } from "@/db/schema/ugc";
import type { UgcEstimate } from "@/lib/ugc/estimate";
import type { LineStatus } from "@/lib/ugc/status";
import type { OwnVoice } from "@/lib/ugc/own-voices";
import type { VoiceOption } from "@/lib/ugc/voices";

export type FaceCard = {
  id: string;
  label: string;
  kind: "synthetic" | "likeness";
  /** "sam" for a ready-made face; null for one this workspace added. */
  stockKey: string | null;
  portraitUrl: string | null;
  usable: boolean;
  /** Why it can't present, in words a person can act on. Empty when usable. */
  reason: string;
  /** "Ready-made", "Made by AI", or "Real person · until Jun 2027". */
  note: string;
  voice: { modelKey: string; vendorVoice: string } | null;
};

export type LibraryPick = { id: string; fileName: string; kind: "image" | "video"; url: string | null };

export type Credits = { used: number; allowance: number; cap: number; remaining: number };

export type TalkingData = {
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
  /** What the brand kit says the business is, to start the brief with. */
  brandBrief: string;
  captions: UgcCaptions;
  /** This video's end card, and the brand's line and length it falls back to. */
  endCard: UgcEndCard;
  brandEndCard: { cta: string; holdSeconds: number; totalSeconds: number };
  faces: FaceCard[];
  voices: VoiceOption[];
  /** Copied voices of real people, made and with live consent. */
  ownVoices: OwnVoice[];
  library: LibraryPick[];
  statuses: LineStatus[];
  estimate: UgcEstimate;
  /** This month's AI credits. Null when they can't be read. */
  credits: Credits | null;
  /** The finished cut, when there is one. */
  /** `seconds` is the probed length of the file; null when it could not be measured. */
  cut: { url: string | null; assetId: string; renderedAt: string; seconds: number | null } | null;
  contentItemId: string | null;
  /** Workspace owners may add a real person. */
  isOwner: boolean;
  aiReady: boolean;
  canPerform: boolean;
  canPortrait: boolean;
  canCopyVoice: boolean;
  /** One voice copy, in credits; null when no rate is set. */
  voiceCopyCredits: number | null;
};
