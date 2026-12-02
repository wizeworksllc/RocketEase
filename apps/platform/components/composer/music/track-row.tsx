"use client";

import { formatClock } from "@/lib/music/choice";
import type { MusicTrack } from "@/lib/music/types";

/** "Upbeat · 112 BPM · No vocals" — what a person scans a list by. */
export function trackMeta(t: MusicTrack) {
  return [t.moods[0], t.bpm ? `${t.bpm} BPM` : null, t.hasVocals ? "Vocals" : "No vocals"].filter(Boolean).join(" · ");
}

export function PlayButton({ label, playing, loading, onClick, solid }: { label: string; playing: boolean; loading: boolean; onClick: () => void; solid?: boolean }) {
  const tone = solid ? "bg-base-content text-base-100" : "border border-base-300 bg-base-100 text-base-content";
  return (
    <button type="button" onClick={onClick} aria-label={`${playing ? "Stop" : "Play"} ${label}`} aria-pressed={playing} className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tone}`}>
      {loading ? (
        <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
      ) : playing ? (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" /><rect x="14" y="5" width="4" height="14" /></svg>
      ) : (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z" /></svg>
      )}
    </button>
  );
}

type Props = { track: MusicTrack; playing: boolean; loading: boolean; onPlay: () => void; onUse: () => void; using: boolean };

export function TrackRow({ track, playing, loading, onPlay, onUse, using }: Props) {
  return (
    <li className="flex items-center gap-3 border-b border-base-200 py-3">
      <PlayButton label={track.title} playing={playing} loading={loading} onClick={onPlay} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold" title={track.title}>{track.title}</div>
        <div className="truncate text-xs text-secondary">{trackMeta(track)}{track.artists.length ? ` · ${track.artists.join(", ")}` : ""}</div>
      </div>
      <span className="w-10 text-right text-xs tabular-nums text-secondary">{formatClock(track.lengthSeconds * 1000)}</span>
      <button type="button" onClick={onUse} disabled={using} className="btn btn-sm btn-outline">{using ? "Adding…" : "Use"}</button>
    </li>
  );
}
