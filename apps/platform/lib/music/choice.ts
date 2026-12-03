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

/** A sound from a network's own library, which that network adds at publish (Instagram Reels). */
export type NetworkSoundMusic = {
  kind: "network_sound";
  network: string;
  soundId: string;
  /** Shown in Create only; the network owns the sound and may rename it. */
  title: string;
  artist: string | null;
  durationMs: number | null;
  musicVolume: number;
  videoVolume: number;
};

/** Photos stay photos, and the network picks a song itself (TikTok's auto_add_music). */
export type NetworkAutoMusic = { kind: "network_auto" };

export type MusicChoice = LibraryMusic | NetworkSoundMusic | NetworkAutoMusic;

const pct = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : fallback);
const str = (v: unknown, max = 300) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

function readLibrary(r: Record<string, unknown>): LibraryMusic | null {
  if (typeof r.trackId !== "string" || !r.trackId || typeof r.catalog !== "string") return null;
  return {
    kind: "library",
    catalog: r.catalog,
    trackId: r.trackId,
    startMs: typeof r.startMs === "number" && r.startMs > 0 ? Math.round(r.startMs) : 0,
    musicVolume: pct(r.musicVolume, DEFAULT_MUSIC_VOLUME),
    videoVolume: pct(r.videoVolume, DEFAULT_VIDEO_VOLUME),
  };
}

function readSound(r: Record<string, unknown>): NetworkSoundMusic | null {
  const network = str(r.network, 40);
  const soundId = str(r.soundId, 200);
  if (!network || !soundId) return null;
  const durationMs = typeof r.durationMs === "number" && r.durationMs > 0 ? Math.round(r.durationMs) : null;
  return { kind: "network_sound", network, soundId, title: str(r.title) ?? "Untitled sound", artist: str(r.artist), durationMs, musicVolume: pct(r.musicVolume, DEFAULT_MUSIC_VOLUME), videoVolume: pct(r.videoVolume, DEFAULT_VIDEO_VOLUME) };
}

export function readMusicChoice(settings: Record<string, unknown> | null | undefined): MusicChoice | null {
  const m = settings?.music;
  if (!m || typeof m !== "object") return null;
  const r = m as Record<string, unknown>;
  if (r.kind === "library") return readLibrary(r);
  if (r.kind === "network_sound") return readSound(r);
  if (r.kind === "network_auto") return { kind: "network_auto" };
  return null;
}

/** Only music WE mix into the file; the network kinds never reach the mixer. */
export function readLibraryMusic(settings: Record<string, unknown> | null | undefined): LibraryMusic | null {
  const c = readMusicChoice(settings);
  return c?.kind === "library" ? c : null;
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
