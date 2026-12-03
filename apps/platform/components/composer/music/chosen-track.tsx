"use client";

import { formatClock, type LibraryMusic } from "@/lib/music/choice";
import type { MusicTrack } from "@/lib/music/types";
import { PlayButton, trackMeta } from "./track-row";
import type { usePreview } from "./use-preview";
import { WaveformRange } from "./waveform-range";

type Props = {
  choice: LibraryMusic;
  track: MusicTrack | null;
  waveform: number[] | null;
  videoSeconds: number | null;
  preview: ReturnType<typeof usePreview>;
  onChange: (c: LibraryMusic) => void;
  onReplace: () => void;
  onRemove: () => void;
};

/** The chosen track: play the part the video will get, move it, and set the two volumes. */
export function ChosenTrack({ choice, track, waveform, videoSeconds, preview, onChange, onReplace, onRemove }: Props) {
  const partSec = videoSeconds ?? 15;
  const label = track?.title ?? "the chosen track";
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <PlayButton solid label={`the part of ${label} your video gets`} playing={preview.playing === "chosen"} loading={preview.loading === "chosen"} onClick={() => preview.toggle(choice.trackId, "chosen", choice.startMs / 1000, partSec)} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{track?.title ?? "Loading…"}</div>
          {track && <div className="truncate text-xs text-secondary">{trackMeta(track)} · {formatClock(track.lengthSeconds * 1000)}</div>}
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={onReplace}>Change</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={onRemove}>Remove</button>
      </div>
      {track && <WaveformRange bars={waveform} trackSeconds={track.lengthSeconds} videoSeconds={videoSeconds} startMs={choice.startMs} onChange={(startMs) => onChange({ ...choice, startMs })} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Volume label="Music volume" value={choice.musicVolume} onChange={(musicVolume) => onChange({ ...choice, musicVolume })} />
        <Volume label="Sound from your video" value={choice.videoVolume} onChange={(videoVolume) => onChange({ ...choice, videoVolume })} />
      </div>
    </div>
  );
}

export function Volume({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-1.5 text-xs font-medium">
      <span className="flex justify-between">{label}<span className="tabular-nums text-secondary">{value === 0 ? "Off" : `${value}%`}</span></span>
      <input type="range" min={0} max={100} step={5} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-base-content" />
    </label>
  );
}
