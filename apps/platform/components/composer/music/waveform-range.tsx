"use client";

import { formatClock, maxStartMs } from "@/lib/music/choice";

type Props = { bars: number[] | null; trackSeconds: number; videoSeconds: number | null; startMs: number; onChange: (ms: number) => void };

/** The track's shape with a box the length of the video; the slider under it moves the box. */
export function WaveformRange({ bars, trackSeconds, videoSeconds, startMs, onChange }: Props) {
  const trackMs = trackSeconds * 1000 || 1;
  const max = maxStartMs(trackSeconds, videoSeconds);
  const windowMs = videoSeconds ? Math.min(videoSeconds * 1000, trackMs) : trackMs - startMs;
  const end = Math.min(trackMs, startMs + windowMs);
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="font-medium">Part of the song</span>
        <span className="text-secondary">{formatClock(startMs)} – {formatClock(end)}</span>
      </div>
      <div className="relative flex h-10 items-center gap-px overflow-hidden rounded-field bg-base-200 px-1.5" aria-hidden="true">
        {(bars ?? Array.from({ length: 72 }, () => 0.4)).map((h, i) => (
          <span key={i} className="flex-1 rounded-full bg-base-content/30" style={{ height: `${Math.max(12, h * 100)}%` }} />
        ))}
        <span className="absolute inset-y-0 rounded-field border-2 border-base-content bg-base-content/5" style={{ left: `${(startMs / trackMs) * 100}%`, width: `${(windowMs / trackMs) * 100}%` }} />
      </div>
      <input
        type="range"
        min={0}
        max={max}
        step={250}
        value={Math.min(startMs, max)}
        disabled={max === 0}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label="Where the music starts"
        aria-valuetext={formatClock(startMs)}
        className="mt-1 w-full accent-base-content"
      />
      <p className="text-xs text-secondary">{hint(videoSeconds, max)}</p>
    </div>
  );
}

function hint(videoSeconds: number | null, max: number) {
  if (!videoSeconds) return "Add a video to pick the part of the song that plays.";
  if (max === 0) return "The song is shorter than your video, so it plays from the start.";
  return "Slide to pick the part that plays. The box is the length of your video.";
}
