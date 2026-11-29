"use client";

import type { TikTokPostSettings } from "@rocketease/providers/client";
import { TikTokPostSettingsPanel } from "./tiktok-post-settings";
import { EMPTY_OVERRIDE, type ComposerChannel } from "./types";
import type { ComposerState } from "./use-composer";

/** One TikTok panel per selected TikTok account, shown whether or not the post is customized per platform. */
export function TikTokSection({ s, channels, workspaceId }: { s: ComposerState; channels: ComposerChannel[]; workspaceId: string }) {
  const tiktok = s.selectedChannels.filter((c) => c.network === "tiktok");
  if (!tiktok.length) return null;
  const video = s.chosenAssets.some((a) => a.kind === "video");
  const set = (id: string, settings: TikTokPostSettings) => s.setOverrides((o) => ({ ...o, [id]: { ...(o[id] ?? EMPTY_OVERRIDE), settings: settings as Record<string, unknown> } }));
  return (
    <div className="flex flex-col gap-3 border-t border-base-300 px-5 py-5">
      {tiktok.map((c) => (
        <TikTokPostSettingsPanel key={c.id} workspaceId={workspaceId} channel={channels.find((x) => x.id === c.id)!} video={video} value={(s.overrides[c.id]?.settings ?? {}) as TikTokPostSettings} onChange={(v) => set(c.id, v)} />
      ))}
    </div>
  );
}
