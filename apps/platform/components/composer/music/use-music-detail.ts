"use client";

import { useEffect, useState } from "react";
import { musicDetail, type MusicDetail } from "@/lib/actions/music";
import type { LibraryMusic } from "@/lib/music/choice";

type Detail = Exclude<MusicDetail, { error: string }>;

/** The chosen track's title and shape, re-read from the catalogue (titles are never trusted from a draft). */
export function useMusicDetail(workspaceId: string, choice: LibraryMusic | null, videoSeconds: number | null) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const trackId = choice?.trackId ?? null;

  useEffect(() => {
    if (!trackId) return setDetail(null);
    if (detail?.track.id === trackId) return;
    let live = true;
    void musicDetail({ workspaceId, trackId, videoSeconds }).then((r) => {
      if (!live) return;
      if ("error" in r) setError(r.error);
      else { setError(null); setDetail(r); }
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, trackId]);

  /** Fetch a newly picked track first, so its best part is known before it becomes the choice. */
  const load = async (id: string): Promise<Detail | null> => {
    const r = await musicDetail({ workspaceId, trackId: id, videoSeconds });
    if ("error" in r) { setError(r.error); return null; }
    setError(null);
    setDetail(r);
    return r;
  };
  return { detail, error, load };
}
