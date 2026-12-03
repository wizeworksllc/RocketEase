"use client";

import { formatClock, type NetworkSoundMusic } from "@/lib/music/choice";
import { NetMark } from "../../library-screen";
import { NETWORK_LABEL } from "../types";
import { Volume } from "./chosen-track";

type Props = { choice: NetworkSoundMusic; onChange: (c: NetworkSoundMusic) => void; onReplace: () => void; onRemove: () => void };

/** A network's own sound: the network adds it at publish, so there is no part to pick and nothing to preview here. */
export function ChosenSound({ choice, onChange, onReplace, onRemove }: Props) {
  const net = NETWORK_LABEL[choice.network] ?? choice.network;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <NetMark network={choice.network} size={28} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{choice.title}</div>
          <div className="truncate text-xs text-secondary">{[choice.artist, choice.durationMs ? formatClock(choice.durationMs) : null, `${net} sound`].filter(Boolean).join(" · ")}</div>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={onReplace}>Change</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={onRemove}>Remove</button>
      </div>
      <p className="text-xs text-secondary">{net} adds this sound when the Reel posts, from the start of the song. It can&apos;t be heard in our preview.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Volume label="Music volume" value={choice.musicVolume} onChange={(musicVolume) => onChange({ ...choice, musicVolume: Math.max(5, musicVolume) })} />
        <Volume label="Sound from your video" value={choice.videoVolume} onChange={(videoVolume) => onChange({ ...choice, videoVolume: Math.max(5, videoVolume) })} />
      </div>
    </div>
  );
}
