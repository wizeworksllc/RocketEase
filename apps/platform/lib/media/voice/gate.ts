/*
 * Which voice a job speaks in, and whether it may — before routing and spend.
 *
 * A stock voice name needs nothing. Any OTHER name is a copied voice: it must
 * be one of this workspace's own, with live consent, or the job is refused.
 * So a vendor voice id typed into a spec can never skip the consent record.
 * A voice row also pins the model and vendor id it speaks with, because a
 * copied voice works with exactly one model.
 */
import { STOCK_VOICES, type GenerationSpec } from "@rocketease/media";
import type { UsageScope } from "./policy";
import { checkVoice, voiceByRemoteId } from "./store";

const isStockName = (name: string) => Object.values(STOCK_VOICES).some((list) => list.includes(name));

type GateInput = { workspaceId: string; spec: GenerationSpec; usage?: UsageScope };

export async function voiceGate({ workspaceId, spec, usage = "organic" }: GateInput): Promise<{ spec: GenerationSpec } | { error: string }> {
  if (spec.jobKind === "voice_clone") {
    if (!spec.voiceId) return { error: "A voice copy needs the person's consent record." };
    const made = await checkVoice(workspaceId, spec.voiceId, usage, new Date(), { making: true });
    return "error" in made ? made : { spec };
  }

  let voiceId = spec.voiceId;
  if (!voiceId && spec.vendorVoice && !isStockName(spec.vendorVoice)) {
    const row = await voiceByRemoteId(workspaceId, spec.vendorVoice);
    if (!row) return { error: "That voice isn't available in this workspace." };
    voiceId = row.id;
  }
  if (!voiceId) return { spec };

  const checked = await checkVoice(workspaceId, voiceId, usage);
  if ("error" in checked) return checked;
  const v = checked.voice;
  if (v.kind === "stock" || !v.remoteVoiceId || !v.modelKey) return { spec: { ...spec, voiceId } };
  return { spec: { ...spec, voiceId, vendorVoice: v.remoteVoiceId, modelKey: v.modelKey } };
}
