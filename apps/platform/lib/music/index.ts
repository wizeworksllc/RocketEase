/*
 * Which music catalogue this process uses — configuration alone, like the AI
 * transport. No `server-only`: the media worker mixes with it.
 *
 *   MUSIC_CATALOG=mock|epidemic   explicit (mock keeps local work from spending credits)
 *   EPIDEMIC_API_KEY set          → Epidemic Sound
 *   PROVIDERS_ENABLE_MOCK=1       → the mock
 *   otherwise                     → none, with a reason
 */
import { epidemicCatalog } from "./epidemic";
import { mockCatalog } from "./mock";
import type { MusicCatalog } from "./types";

function epidemic(): MusicCatalog | null {
  const key = process.env.EPIDEMIC_API_KEY?.trim();
  return key ? epidemicCatalog(key) : null;
}

export function musicCatalog(): MusicCatalog | null {
  const pick = process.env.MUSIC_CATALOG?.trim();
  if (pick === "mock") return mockCatalog;
  if (pick === "epidemic") return epidemic();
  return epidemic() ?? (process.env.PROVIDERS_ENABLE_MOCK === "1" ? mockCatalog : null);
}

/** The catalogue a stored choice came from, even if the default has moved on. */
export function catalogFor(key: string): MusicCatalog | null {
  if (key === "mock") return process.env.PROVIDERS_ENABLE_MOCK === "1" || process.env.MUSIC_CATALOG === "mock" ? mockCatalog : null;
  if (key === "epidemic") return epidemic();
  return null;
}

export { MusicError, musicErrorText } from "./types";
export type { MusicCatalog, MusicTrack, MusicMood } from "./types";
