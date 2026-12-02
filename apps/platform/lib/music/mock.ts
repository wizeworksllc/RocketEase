/*
 * The mock catalogue: a first-class adapter, like the mock provider. Its tracks
 * are REAL audio (synthesised WAV), so preview, mix and publish run end to end
 * locally with zero spend. Titles say "Demo" so nobody mistakes them for licensed music.
 */
import type { MusicCatalog, MusicMood, MusicTrack } from "./types";

const MOODS: MusicMood[] = ["Upbeat", "Calm", "Warm", "Cinematic", "Corporate", "Lo-fi"].map((name) => ({ id: name.toLowerCase(), name }));

const ROWS: [string, string, number, number, boolean][] = [
  ["Demo · Open Road", "upbeat", 112, 64, false],
  ["Demo · Morning Light", "warm", 92, 58, false],
  ["Demo · Paper Planes", "upbeat", 124, 48, true],
  ["Demo · Slow Pour", "lo-fi", 78, 72, false],
  ["Demo · Big Reveal", "cinematic", 100, 40, false],
  ["Demo · Clean Desk", "corporate", 110, 56, false],
  ["Demo · Sunday Market", "warm", 104, 62, true],
  ["Demo · Night Shift", "calm", 85, 70, false],
];

export const MOCK_TRACKS: MusicTrack[] = ROWS.map(([title, mood, bpm, len, vocals], i) => ({
  id: `mock-${i + 1}`,
  title,
  artists: ["RocketEase demo"],
  lengthSeconds: len,
  bpm,
  moods: [MOODS.find((m) => m.id === mood)!.name],
  genres: [],
  hasVocals: vocals,
  coverUrl: null,
}));

const SAMPLE_RATE = 22_050;

/** A plucked chord on every beat over a four-chord loop: real, decodable, and obviously a demo. */
export function synthWav(track: MusicTrack): Buffer {
  const n = Math.round(track.lengthSeconds * SAMPLE_RATE);
  const pcm = Buffer.alloc(n * 2);
  const beat = 60 / (track.bpm ?? 100);
  const roots = [220, 174.61, 261.63, 196].map((f, k) => f * (1 + (Number(track.id.split("-")[1]) % 3) * 0.06 * (k % 2)));
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const root = roots[Math.floor(t / (beat * 4)) % roots.length];
    const env = Math.exp(-((t % beat) / beat) * 4);
    const s = (Math.sin(2 * Math.PI * root * t) + 0.6 * Math.sin(2 * Math.PI * root * 1.26 * t) + 0.5 * Math.sin(2 * Math.PI * root * 1.5 * t)) * env * 0.22;
    pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), i * 2);
  }
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8);
  h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SAMPLE_RATE, 24); h.writeUInt32LE(SAMPLE_RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

const find = (id: string) => MOCK_TRACKS.find((t) => t.id === id) ?? null;

export const mockCatalog: MusicCatalog = {
  key: "mock",
  label: "Demo music",
  async search(q) {
    const term = q.term?.trim().toLowerCase();
    const hits = MOCK_TRACKS.filter((t) => (!term || `${t.title} ${t.moods.join(" ")}`.toLowerCase().includes(term)) && (!q.moodId || t.moods.some((m) => m.toLowerCase() === q.moodId)) && (!q.instrumental || !t.hasVocals));
    const offset = q.offset ?? 0;
    const limit = q.limit ?? 30;
    return { tracks: hits.slice(offset, offset + limit), nextOffset: offset + limit < hits.length ? offset + limit : null };
  },
  async moods() { return MOODS; },
  async tracks(ids) { return ids.map(find).filter((t): t is MusicTrack => Boolean(t)); },
  async preview(id) { return { url: `/api/music/mock/${encodeURIComponent(id)}`, expiresAt: new Date(Date.now() + 86_400_000) }; },
  async download(id) {
    const t = find(id);
    if (!t) throw new Error("Unknown demo track");
    return { bytes: synthWav(t), mimeType: "audio/wav" };
  },
  async waveform(id, bars) {
    const t = find(id);
    if (!t) return null;
    const seed = Number(id.split("-")[1]);
    return Array.from({ length: bars }, (_, i) => Number((0.35 + 0.65 * Math.abs(Math.sin(i * 0.37 + seed) * Math.cos(i * 0.11 + seed / 2))).toFixed(3)));
  },
  async highlight(id, seconds) {
    const t = find(id);
    if (!t) return null;
    const startMs = Math.max(0, Math.min(8000, (t.lengthSeconds - seconds) * 1000));
    return { startMs, endMs: startMs + seconds * 1000 };
  },
};
