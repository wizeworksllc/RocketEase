"use client";

import { useEffect, useState } from "react";
import type { NetworkSound } from "@rocketease/providers/client";
import type { MusicTrack } from "@/lib/music/types";
import { NETWORK_LABEL, type ComposerChannel } from "../types";
import { LibraryTab } from "./library-tab";
import { NetworkSounds } from "./network-sounds";
import type { usePreview } from "./use-preview";

type Props = {
  workspaceId: string;
  catalogLabel: string;
  demo: boolean;
  preview: ReturnType<typeof usePreview>;
  /** The account whose own sounds the second tab searches; null hides the tab. */
  soundChannel: ComposerChannel | null;
  onPick: (t: MusicTrack) => Promise<void>;
  onPickSound: (s: NetworkSound, channel: ComposerChannel) => void;
  onClose: () => void;
};

/** Choose music: the licensed library (every network), or a network's own sounds (that network only). */
export function MusicPicker({ workspaceId, catalogLabel, demo, preview, soundChannel, onPick, onPickSound, onClose }: Props) {
  const [tab, setTab] = useState<"library" | "sounds">("library");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const switchTo = (t: typeof tab) => { preview.stop(); setTab(t); };
  const tabClass = (on: boolean) => `border-b-2 py-3 text-sm font-medium ${on ? "border-base-content" : "border-transparent text-secondary"}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="music-h" className="flex max-h-11/12 w-full max-w-215 flex-col rounded-box border border-base-300 bg-base-100" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 pt-5">
          <h2 id="music-h" className="text-lg font-semibold">Choose music</h2>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>Close</button>
        </div>
        {soundChannel && (
          <div role="tablist" className="mt-2 flex gap-7 border-b border-base-300 px-6">
            <button type="button" role="tab" aria-selected={tab === "library"} className={tabClass(tab === "library")} onClick={() => switchTo("library")}>Cleared for every network</button>
            <button type="button" role="tab" aria-selected={tab === "sounds"} className={tabClass(tab === "sounds")} onClick={() => switchTo("sounds")}>{NETWORK_LABEL[soundChannel.network] ?? soundChannel.network} sounds</button>
          </div>
        )}
        {tab === "library" || !soundChannel ? (
          <LibraryTab workspaceId={workspaceId} catalogLabel={catalogLabel} demo={demo} preview={preview} onPick={onPick} />
        ) : (
          <NetworkSounds workspaceId={workspaceId} channel={soundChannel} preview={preview} onPick={(s) => onPickSound(s, soundChannel)} />
        )}
      </div>
    </div>
  );
}
