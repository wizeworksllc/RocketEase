/*
 * Which kinds "Make with AI" offers here. A kind is absent, not locked, when
 * the deployment has no model for it or the organization is not in the beta.
 */
import "server-only";
import { hasFeature } from "@/lib/features";
import { canGenerate } from "@/lib/media/jobs";
import type { MakeKind } from "@/components/make/kind-switch";

export async function makeKinds(organizationId: string): Promise<MakeKind[]> {
  const beta = await hasFeature(organizationId, "media.generation");
  const kinds: MakeKind[] = [];
  if (canGenerate("scene_still")) kinds.push("picture");
  if (beta && canGenerate("broll")) kinds.push("video");
  if (beta) kinds.push("talking");
  return kinds;
}
