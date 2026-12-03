"use client";

import { useRef, useState } from "react";
import { previewMusic } from "@/lib/actions/music";
import { useTrackPlayer } from "./use-track-player";

/**
 * Previews by track id. A preview URL is asked for once per track per page view
 * (the server caches it for a day), because on the free tier every ask costs credits.
 */
export function usePreview(workspaceId: string) {
  const player = useTrackPlayer();
  const urls = useRef(new Map<string, string>());
  const [error, setError] = useState<string | null>(null);

  const urlFor = async (trackId: string) => {
    const known = urls.current.get(trackId);
    if (known) return known;
    const r = await previewMusic({ workspaceId, trackId });
    if ("error" in r) { setError(r.error); return null; }
    urls.current.set(trackId, r.url);
    return r.url;
  };

  /** Play `forSec` seconds from `fromSec` under `key` (a track id, or "chosen" for the post's part). */
  const play = async (trackId: string, key = trackId, fromSec = 0, forSec?: number) => {
    setError(null);
    const url = await urlFor(trackId);
    if (url) await player.play(key, url, fromSec, forSec);
  };

  const toggle = (trackId: string, key = trackId, fromSec = 0, forSec?: number) => (player.playing === key ? player.stop() : void play(trackId, key, fromSec, forSec));
  /** A URL the network handed us already (Instagram sounds): free to play, nothing to ask for. */
  const toggleUrl = (key: string, url: string) => (player.playing === key ? player.stop() : void player.play(key, url, 0));
  return { playing: player.playing, loading: player.loading, stop: player.stop, toggle, toggleUrl, error };
}
