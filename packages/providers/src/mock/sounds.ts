/*
 * The demo network's own sound library, so the "network sounds" tab and the
 * publish hand-off run locally. Titles say they are demo sounds; nothing plays.
 */
import type { NetworkSound } from "../music";

const SOUNDS: NetworkSound[] = [
  { id: "mock-sound-1", title: "Demo sound: Sunrise", artist: "Demo network", durationMs: 30_000, coverUrl: null, previewUrl: null },
  { id: "mock-sound-2", title: "Demo sound: Night drive", artist: "Demo network", durationMs: 45_000, coverUrl: null, previewUrl: null },
  { id: "mock-sound-3", title: "Demo sound: Market day", artist: "Demo network", durationMs: 20_000, coverUrl: null, previewUrl: null },
];

export function searchMockSounds(term?: string): NetworkSound[] {
  const t = term?.trim().toLowerCase();
  return t ? SOUNDS.filter((s) => s.title.toLowerCase().includes(t)) : SOUNDS;
}
