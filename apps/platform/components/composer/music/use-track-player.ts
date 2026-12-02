"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type HlsLike = { loadSource(u: string): void; attachMedia(a: HTMLMediaElement): void; destroy(): void };

/**
 * One player for the whole picker: starting a track stops the last one. Epidemic
 * previews are HLS, which Safari plays natively and everyone else plays through
 * hls.js (loaded only when needed). `forSec` stops playback at the end of a part.
 */
export function useTrackPlayer() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const hls = useRef<HlsLike | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [loading, setLoading] = useState<string | null>(null);

  const stop = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    audio.current?.pause();
    hls.current?.destroy();
    hls.current = null;
    setPlaying(null);
    setLoading(null);
  }, []);

  const play = useCallback(async (key: string, url: string, fromSec = 0, forSec?: number) => {
    stop();
    setLoading(key);
    const a = audio.current ?? (audio.current = new Audio());
    a.onended = () => setPlaying(null);
    if (url.includes(".m3u8") && !a.canPlayType("application/vnd.apple.mpegurl")) {
      const { default: Hls } = await import("hls.js");
      if (!Hls.isSupported()) return setLoading(null);
      const h = new Hls() as unknown as HlsLike;
      h.loadSource(url);
      h.attachMedia(a);
      hls.current = h;
    } else {
      a.src = url;
    }
    const start = () => {
      a.currentTime = fromSec;
      void a.play().then(() => { setLoading(null); setPlaying(key); }).catch(() => setLoading(null));
      if (forSec) timer.current = setTimeout(stop, forSec * 1000);
    };
    if (a.readyState >= 1) start();
    else a.addEventListener("loadedmetadata", start, { once: true });
  }, [stop]);

  useEffect(() => stop, [stop]);
  return { playing, loading, play, stop };
}
