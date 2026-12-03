"use client";

import { useEffect, useState } from "react";
import { Input } from "@wizeworks/silicaui-react";
import type { NetworkSound } from "@rocketease/providers/client";
import { searchNetworkSounds } from "@/lib/actions/music-sounds";
import { formatClock } from "@/lib/music/choice";
import { NetMark } from "../../library-screen";
import { NETWORK_LABEL, type ComposerChannel } from "../types";
import { PlayButton } from "./track-row";
import type { usePreview } from "./use-preview";

type Props = { workspaceId: string; channel: ComposerChannel; preview: ReturnType<typeof usePreview>; onPick: (s: NetworkSound) => void };

/** The "Instagram sounds" tab: the network's own library, searched as the account the post goes to. */
export function NetworkSounds({ workspaceId, channel, preview, onPick }: Props) {
  const [term, setTerm] = useState("");
  const [sounds, setSounds] = useState<NetworkSound[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const net = NETWORK_LABEL[channel.network] ?? channel.network;

  useEffect(() => {
    let live = true;
    const t = setTimeout(async () => {
      const r = await searchNetworkSounds({ workspaceId, channelId: channel.id, term: term || undefined });
      if (!live) return;
      if ("error" in r) return setError(r.error);
      setError(null);
      setSounds(r.sounds);
    }, term ? 350 : 0);
    return () => { live = false; clearTimeout(t); };
  }, [workspaceId, channel.id, term]);

  return (
    <>
      <div className="flex flex-col gap-3 px-6 pt-4">
        <div className="flex items-start gap-3 rounded-box border border-base-300 p-3 text-sm">
          <NetMark network={channel.network} size={20} />
          <p><strong>{net} adds this sound when the Reel posts.</strong> It works on {net} Reels only. Your other networks get the video with no music. The song shows by name on the Reel.</p>
        </div>
        <Input type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder={`Search ${net} sounds`} aria-label={`Search ${net} sounds`} className="w-full" />
        <p className="text-xs text-secondary">{term ? "Results" : "Trending now"} · from {net}, for {channel.handle ?? channel.name}</p>
      </div>
      <div className="min-h-60 flex-1 overflow-y-auto px-6">
        {error && <p role="alert" className="py-6 text-sm">{error}</p>}
        {!error && !sounds && <p className="py-6 text-sm text-secondary" aria-live="polite">Loading sounds…</p>}
        {!error && sounds?.length === 0 && <p className="py-6 text-sm text-secondary">No sounds match. Try another word.</p>}
        <ul>
          {sounds?.map((s) => (
            <li key={s.id} className="flex items-center gap-3 border-b border-base-200 py-3">
              {s.coverUrl ? <img src={s.coverUrl} alt="" className="h-11 w-11 shrink-0 rounded-field object-cover" /> : <span className="h-11 w-11 shrink-0 rounded-field bg-base-200" aria-hidden="true" />}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold" title={s.title}>{s.title}</div>
                <div className="truncate text-xs text-secondary">{s.artist ?? net}</div>
              </div>
              {s.durationMs !== null && <span className="w-10 text-right text-xs tabular-nums text-secondary">{formatClock(s.durationMs)}</span>}
              {s.previewUrl && <PlayButton label={s.title} playing={preview.playing === `sound:${s.id}`} loading={preview.loading === `sound:${s.id}`} onClick={() => preview.toggleUrl(`sound:${s.id}`, s.previewUrl!)} />}
              <button type="button" className="btn btn-sm btn-outline" onClick={() => onPick(s)}>Use on {net}</button>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-1 border-t border-base-300 bg-base-200 px-6 py-4 text-sm">
        <p className="font-medium">If you pick a {net} sound</p>
        <p className="text-xs">{net} Reel: the sound plays. Every other network: no music.</p>
        <p className="text-xs text-secondary">{net} can&apos;t be heard in our preview before it posts.</p>
      </div>
    </>
  );
}
