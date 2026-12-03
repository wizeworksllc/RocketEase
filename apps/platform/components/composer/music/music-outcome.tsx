"use client";

import { isDraft, type PublishFormat, type TikTokPostSettings } from "@rocketease/providers/client";
import type { MusicChoice } from "@/lib/music/choice";
import { planMusic, type MusicPlan } from "@/lib/music/plan";
import { NetMark } from "../../library-screen";
import { NETWORK_LABEL } from "../types";
import type { ComposerState } from "../use-composer";

function words(plan: Exclude<MusicPlan, { kind: "none" }>, network: string) {
  const net = NETWORK_LABEL[network] ?? network;
  if (plan.kind === "mix_video") return "plays in the video";
  if (plan.kind === "mix_photos") return "a short video with the music";
  return plan.kind === "network_sound" ? `${net} adds the sound` : `${net} adds a song it picks`;
}

/** What happens on each selected network, and what it costs — said before anyone schedules. Same rules as publish (lib/music/plan.ts). */
export function MusicOutcome({ s, choice, credits }: { s: ComposerState; choice: MusicChoice; credits: number | null }) {
  const hasVideo = s.chosenAssets.some((a) => a.kind === "video");
  const photoCount = s.chosenAssets.filter((a) => a.kind === "image").length;
  const format: PublishFormat = hasVideo ? "video" : photoCount > 1 ? "carousel" : "image";
  return (
    <div className="flex flex-col gap-2 rounded-field bg-base-200 p-3 text-xs">
      <ul className="flex flex-col gap-1.5">
        {s.selectedChannels.map((c) => {
          const plan = planMusic(choice, { network: c.network, format, formats: c.formats as PublishFormat[], hasVideo, photoCount, draft: isDraft((s.overrides[c.id]?.settings ?? {}) as TikTokPostSettings) });
          return (
            <li key={c.id} className="flex items-center gap-1.5">
              <NetMark network={c.network} size={14} />{c.name}: {plan.kind === "none" ? `no music. ${plan.reason === "No music." ? "" : plan.reason}` : words(plan, c.network)}
            </li>
          );
        })}
      </ul>
      {choice.kind === "library" && <p className="text-secondary">{credits === null ? "Music price isn't set yet." : `Uses ${credits} credits once, when the music is mixed in. Moving the post to a new time doesn't charge again.`}</p>}
      {choice.kind !== "library" && <p className="text-secondary">No credits: the network adds the music itself.</p>}
    </div>
  );
}
