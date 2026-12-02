"use client";

import { useEffect, useState } from "react";
import { Input } from "@wizeworks/silicaui-react";
import { searchMusic } from "@/lib/actions/music";
import type { MusicMood, MusicTrack } from "@/lib/music/types";
import { TrackRow } from "./track-row";
import type { usePreview } from "./use-preview";

type Props = { workspaceId: string; catalogLabel: string; demo: boolean; preview: ReturnType<typeof usePreview>; onPick: (t: MusicTrack) => Promise<void>; onClose: () => void };
type Query = { term: string; moodId: string | null; instrumental: boolean; offset: number };

/** Search the licensed library. One tab for now; Instagram's own sounds join in the next stage. */
export function MusicPicker({ workspaceId, catalogLabel, demo, preview, onPick, onClose }: Props) {
  const [q, setQ] = useState<Query>({ term: "", moodId: null, instrumental: false, offset: 0 });
  const [moods, setMoods] = useState<MusicMood[] | null>(null);
  const [page, setPage] = useState<{ tracks: MusicTrack[]; nextOffset: number | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [using, setUsing] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    let live = true;
    const t = setTimeout(async () => {
      const r = await searchMusic({ workspaceId, term: q.term || undefined, moodId: q.moodId ?? undefined, instrumental: q.instrumental, offset: q.offset, withMoods: moods === null });
      if (!live) return;
      if ("error" in r) return setError(r.error);
      setError(null);
      setPage({ tracks: r.tracks, nextOffset: r.nextOffset });
      if (r.moods) setMoods(r.moods);
    }, q.term ? 350 : 0);
    return () => { live = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, q]);

  const set = (patch: Partial<Query>) => setQ((old) => ({ ...old, offset: 0, ...patch }));
  const use = async (t: MusicTrack) => { setUsing(t.id); preview.stop(); await onPick(t); setUsing(null); };
  const chip = (on: boolean) => `rounded-full border px-3 py-1.5 text-xs font-medium ${on ? "border-base-content bg-base-content text-base-100" : "border-base-300"}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="music-h" className="flex max-h-11/12 w-full max-w-215 flex-col rounded-box border border-base-300 bg-base-100" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 pt-5">
          <h2 id="music-h" className="text-lg font-semibold">Choose music</h2>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>Close</button>
        </div>
        <div className="flex flex-col gap-3 px-6 pt-4">
          <Input type="search" value={q.term} onChange={(e) => set({ term: e.target.value })} placeholder="Search by mood, genre or tempo" aria-label="Search music" className="w-full" autoFocus />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter">
            {(moods ?? []).map((m) => (
              <button key={m.id} type="button" aria-pressed={q.moodId === m.id} className={chip(q.moodId === m.id)} onClick={() => set({ moodId: q.moodId === m.id ? null : m.id })}>{m.name}</button>
            ))}
            <button type="button" aria-pressed={q.instrumental} className={chip(q.instrumental)} onClick={() => set({ instrumental: !q.instrumental })}>No vocals</button>
          </div>
        </div>
        <div className="min-h-60 flex-1 overflow-y-auto px-6 pt-2">
          {error && <p role="alert" className="py-6 text-sm">{error}</p>}
          {!error && !page && <p className="py-6 text-sm text-secondary" aria-live="polite">Loading music…</p>}
          {!error && page?.tracks.length === 0 && <p className="py-6 text-sm text-secondary">No tracks match. Try another word or clear a filter.</p>}
          <ul>
            {page?.tracks.map((t) => (
              <TrackRow key={t.id} track={t} playing={preview.playing === t.id} loading={preview.loading === t.id} onPlay={() => preview.toggle(t.id)} onUse={() => void use(t)} using={using === t.id} />
            ))}
          </ul>
          {page && (q.offset > 0 || page.nextOffset !== null) && (
            <div className="flex justify-between py-3">
              <button type="button" className="btn btn-ghost btn-sm" disabled={q.offset === 0} onClick={() => setQ((o) => ({ ...o, offset: Math.max(0, o.offset - 30) }))}>Previous</button>
              <button type="button" className="btn btn-ghost btn-sm" disabled={page.nextOffset === null} onClick={() => setQ((o) => ({ ...o, offset: page.nextOffset ?? o.offset }))}>Next</button>
            </div>
          )}
          {preview.error && <p role="alert" className="pb-3 text-sm">{preview.error}</p>}
        </div>
        <p className="border-t border-base-300 bg-base-200 px-6 py-4 text-sm text-secondary">
          {demo ? "Demo tracks for testing. They are not licensed music." : `Music from ${catalogLabel}. We mix the track into your video, so it plays the same on every network.`} You can&apos;t upload your own music.
        </p>
      </div>
    </div>
  );
}
