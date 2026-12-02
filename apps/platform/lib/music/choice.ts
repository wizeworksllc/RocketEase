/*
 * A post's music, as stored on every variant's `settings.music`.
 *
 * Settings are untyped JSON, so this is ALWAYS read through `readMusicChoice` —
 * the same discipline as lib/grid/cover.ts. Client-safe: no Node imports.
 */

export const DEFAULT_MUSIC_VOLUME = 35;
export const DEFAULT_VIDEO_VOLUME = 80;

/** Licensed music we mix into the video file, so it plays the same on every network. */
export type LibraryMusic = {
  kind: "library";
  catalog: string;
  trackId: string;
  /** Where in the track the video starts. */
  startMs: number;
  /** 0–100; 0 mutes. */
  musicVolume: number;
  /** The video's own sound, 0–100. */
  videoVolume: number;
};

export type MusicChoice = LibraryMusic;

const pct = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : fallback);

export function readMusicChoice(settings: Record<string, unknown> | null | undefined): MusicChoice | null {
  const m = settings?.music;
  if (!m || typeof m !== "object") return null;
  const r = m as Record<string, unknown>;
  if (r.kind !== "library" || typeof r.trackId !== "string" || !r.trackId || typeof r.catalog !== "string") return null;
  return {
    kind: "library",
    catalog: r.catalog,
    trackId: r.trackId,
    startMs: typeof r.startMs === "number" && r.startMs > 0 ? Math.round(r.startMs) : 0,
    musicVolume: pct(r.musicVolume, DEFAULT_MUSIC_VOLUME),
    videoVolume: pct(r.videoVolume, DEFAULT_VIDEO_VOLUME),
  };
}

/** Settings with the music set (or removed with null), every other key kept. */
export function withMusic(settings: Record<string, unknown>, choice: MusicChoice | null): Record<string, unknown> {
  const { music: _old, ...rest } = settings;
  return choice ? { ...rest, music: choice } : rest;
}

/** 0–100 → gain in dB for ffmpeg's `volume`; null means "leave it out". 100 is unity. */
export function volumeDb(percent: number): number | null {
  if (percent <= 0) return null;
  return Number((20 * Math.log10(percent / 100)).toFixed(2));
}

/** The latest start that still fills a video of `videoSeconds`; 0 when the track is shorter. */
export function maxStartMs(trackSeconds: number, videoSeconds: number | null): number {
  if (!videoSeconds) return Math.max(0, Math.round(trackSeconds * 1000) - 1000);
  return Math.max(0, Math.round((trackSeconds - videoSeconds) * 1000));
}

export const formatClock = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
