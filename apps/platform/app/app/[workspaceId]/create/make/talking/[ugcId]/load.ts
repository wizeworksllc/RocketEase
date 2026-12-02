/*
 * Loader for "Person talking". The beta gate, the row, and everything the
 * page shows. Ready-made faces are seeded here, once per workspace.
 */
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { workspace } from "@/db/schema/app";
import { ugcVideo } from "@/db/schema/ugc";
import { aiConfigured } from "@/lib/ai/client";
import { aiUsageSummary } from "@/lib/ai/usage/meter";
import { loadBrandKit } from "@/lib/brand/load";
import { hasFeature } from "@/lib/features";
import { readBrandKit } from "@/lib/brand/read";
import { brandCaptionLook } from "@/lib/media/captions/look";
import { END_CARD_FADE_MS, readEndCard } from "@/lib/media/end-card/settings";
import { creditsForQuantity, parseCreditRates } from "@/lib/media/credit-rates";
import { canGenerate, modelsAvailableFor } from "@/lib/media/jobs";
import { requireWorkspace } from "@/lib/session";
import { listPresenters } from "@/lib/ugc/presenters";
import { ensureStockFaces } from "@/lib/ugc/stock-faces";
import { estimateUgc } from "@/lib/ugc/estimate";
import { lineStatuses } from "@/lib/ugc/status";
import { ownVoices } from "@/lib/ugc/own-voices";
import { voiceOptions } from "@/lib/ugc/voices";
import type { Credits, TalkingData } from "@/components/make/talking/types";
import { cutOf, faceCards, libraryPicks } from "./cards";

export type TalkingLoad = { kind: "ok"; data: TalkingData } | { kind: "absent" };

async function credits(workspaceId: string): Promise<Credits | null> {
  const s = await aiUsageSummary(workspaceId).catch(() => null);
  return s ? { used: s.budget.used, allowance: s.budget.allowance, cap: s.budget.cap, remaining: s.budget.remaining } : null;
}

/** One voice copy, in credits. Unpriced is null, never 0. */
function copyCredits(): number | null {
  const key = modelsAvailableFor("voice_clone")[0]?.key;
  const rates = parseCreditRates(process.env.AI_MEDIA_CREDIT_RATES_JSON);
  return key && rates[key] !== undefined ? creditsForQuantity(key, 1, rates) : null;
}

async function brandBrief(workspaceId: string): Promise<string> {
  const kit = await loadBrandKit(workspaceId).catch(() => null);
  const name = kit?.identity.displayName.trim() ?? "";
  const line = kit?.identity.oneLiner.trim() ?? "";
  return name && line ? `${name}: ${line}` : line || name;
}

export async function loadTalking(workspaceId: string, ugcId: string): Promise<TalkingLoad> {
  const ctx = await requireWorkspace(workspaceId);
  if (!(await hasFeature(ctx.workspace.organizationId, "media.generation"))) return { kind: "absent" };
  const [row] = await db.select().from(ugcVideo).where(and(eq(ugcVideo.id, ugcId), eq(ugcVideo.workspaceId, workspaceId)));
  if (!row) return { kind: "absent" };

  await ensureStockFaces({ organizationId: ctx.workspace.organizationId, workspaceId, userId: ctx.session.user.id });
  const presenters = await listPresenters(workspaceId);
  const face = presenters.find((p) => p.id === row.presenterId) ?? null;
  const own = await ownVoices(workspaceId);
  const [faces, library, statuses, cut, budget, brief, [ws]] = await Promise.all([
    faceCards(workspaceId, presenters, row.usage, own), libraryPicks(workspaceId), lineStatuses(row, face), cutOf(row.contentItemId), credits(workspaceId), brandBrief(workspaceId),
    db.select({ settings: workspace.settings }).from(workspace).where(eq(workspace.id, workspaceId)),
  ]);
  const card = readEndCard(ws?.settings, readBrandKit(ws?.settings ?? {}));
  return {
    kind: "ok",
    data: {
      workspaceId, ugcId,
      title: row.title, state: row.state, error: row.error, lines: row.lines,
      presenterId: row.presenterId, voiceModelKey: row.voiceModelKey, vendorVoice: row.vendorVoice, usage: row.usage,
      brief: row.brief ?? null, brandBrief: brief,
      captions: row.captions ?? { on: true, look: brandCaptionLook(ws?.settings) },
      endCard: row.endCard ?? { on: card.on, cta: null },
      brandEndCard: { cta: card.cta, holdSeconds: card.holdMs / 1000, totalSeconds: (END_CARD_FADE_MS + card.holdMs) / 1000 },
      faces, voices: voiceOptions(), ownVoices: own, library, statuses,
      estimate: estimateUgc(row.lines, row.voiceModelKey, modelsAvailableFor("performance")[0]?.key ?? null, statuses),
      credits: budget, cut, contentItemId: row.contentItemId,
      isOwner: ctx.workspace.role === "owner",
      aiReady: aiConfigured(), canPerform: canGenerate("performance"), canPortrait: canGenerate("scene_still"), canCopyVoice: canGenerate("voice_clone"), voiceCopyCredits: copyCredits(),
    },
  };
}
