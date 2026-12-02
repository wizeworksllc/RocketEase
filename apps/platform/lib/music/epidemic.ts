/*
 * Epidemic Sound API (developers.epidemicsound.com, read 2026-12-01).
 *
 * Auth is one API key as a Bearer token, server-side only. COST is the thing to
 * design around: a stream (preview) is 100 credits and a download 1,000, charged
 * on EVERY call, repeats included; search, browse and metadata are free but count
 * toward the daily request limit. So callers cache previews and store downloads
 * (lib/music/cache.ts) — nothing here calls a charged endpoint on its own.
 */
import { MusicError, type MusicCatalog, type MusicMood, type MusicPage, type MusicSearch, type MusicTrack } from "./types";

export const EPIDEMIC_BASE = "https://api.epidemicsound.com";
const SEARCH_MAX = 60; // documented maximum for /v0/tracks/search
const TIMEOUT_MS = 20_000;

type Fetch = typeof fetch;
type RawTrack = {
  id: string; title: string; mainArtists?: string[]; length?: number; bpm?: number | null;
  moods?: { name: string }[]; genres?: { name: string }[]; hasVocals?: boolean;
  images?: Record<string, string | undefined>; waveformUrl?: string | null;
};

/** Documented in seconds; a value past an hour is read as milliseconds rather than trusted. */
const seconds = (n: number | undefined) => (typeof n !== "number" || n <= 0 ? 0 : n > 3600 ? Math.round(n / 1000) : n);

export function toTrack(t: RawTrack): MusicTrack {
  return {
    id: t.id,
    title: t.title,
    artists: t.mainArtists ?? [],
    lengthSeconds: seconds(t.length),
    bpm: typeof t.bpm === "number" ? t.bpm : null,
    moods: (t.moods ?? []).map((m) => m.name),
    genres: (t.genres ?? []).map((g) => g.name),
    hasVocals: Boolean(t.hasVocals),
    coverUrl: t.images?.S ?? t.images?.default ?? null,
  };
}

/** BBC audiowaveform JSON ([min, max, …] pairs) → `bars` peaks in 0–1. */
export function peaksFromWaveform(data: number[], bars: number): number[] {
  const peaks: number[] = [];
  for (let i = 0; i + 1 < data.length; i += 2) peaks.push(Math.max(Math.abs(data[i]), Math.abs(data[i + 1])));
  if (!peaks.length) return [];
  const top = Math.max(...peaks) || 1;
  const per = peaks.length / bars;
  return Array.from({ length: bars }, (_, b) => {
    const slice = peaks.slice(Math.floor(b * per), Math.max(Math.floor(b * per) + 1, Math.floor((b + 1) * per)));
    return Number((Math.max(...slice) / top).toFixed(3));
  });
}

function failure(status: number, message: string): MusicError {
  if (status === 402) return new MusicError(message || "Out of credits", "out_of_credits");
  if (status === 429) return new MusicError(message || "Rate limited", "rate_limit");
  if (status === 404) return new MusicError(message || "Not found", "not_found");
  if (status === 401 || status === 403) return new MusicError(message || "Not allowed", "unconfigured");
  return new MusicError(message || `Epidemic Sound answered ${status}`, "unavailable");
}

export function epidemicCatalog(apiKey: string, f: Fetch = fetch): MusicCatalog {
  async function call<T>(path: string, init?: RequestInit & { userKey?: string }): Promise<T> {
    const headers: Record<string, string> = { Authorization: `Bearer ${apiKey}`, Accept: "application/json" };
    if (init?.userKey) headers["x-partner-user-id"] = init.userKey;
    if (init?.body) headers["Content-Type"] = "application/json";
    const res = await f(`${EPIDEMIC_BASE}${path}`, { ...init, headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { message?: string } | null;
      throw failure(res.status, body?.message ?? "");
    }
    return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
  }
  const rawTracks = async (ids: string[]) => {
    const out: RawTrack[] = [];
    for (let i = 0; i < ids.length; i += 50) {
      const q = ids.slice(i, i + 50).map((id) => `trackId=${encodeURIComponent(id)}`).join("&");
      out.push(...(await call<{ tracks: RawTrack[] }>(`/v0/tracks/metadata?${q}`)).tracks);
    }
    return out;
  };

  return {
    key: "epidemic",
    label: "Epidemic Sound",
    // developers.epidemicsound.com pricing, read 2026-12-01: stream 100, download 1,000 per call.
    credits: { preview: 100, download: 1000 },
    async search(q: MusicSearch): Promise<MusicPage> {
      const limit = Math.min(q.limit ?? 30, SEARCH_MAX);
      const offset = q.offset ?? 0;
      const p = new URLSearchParams({ limit: String(limit), offset: String(offset) });
      if (q.moodId) p.append("mood", q.moodId);
      if (q.instrumental) p.append("vocalType", "NONE");
      const term = q.term?.trim().slice(0, 500);
      if (term) p.set("term", term);
      const r = await call<{ tracks: RawTrack[]; links?: { next?: string | null } }>(`/v0/tracks${term ? "/search" : ""}?${p}`);
      return { tracks: r.tracks.map(toTrack), nextOffset: r.links?.next && r.tracks.length === limit ? offset + limit : null };
    },
    async moods(): Promise<MusicMood[]> {
      const r = await call<{ moods: { id: string; name: string }[] }>("/v0/moods?type=featured&limit=20");
      return r.moods.map((m) => ({ id: m.id, name: m.name }));
    },
    async tracks(ids) {
      return ids.length ? (await rawTracks(ids)).map(toTrack) : [];
    },
    async preview(id) {
      const r = await call<{ url: string; expires: string }>(`/v0/tracks/${encodeURIComponent(id)}/stream`);
      return { url: r.url, expiresAt: new Date(r.expires) };
    },
    async download(id) {
      const r = await call<{ url: string }>(`/v0/tracks/${encodeURIComponent(id)}/download?format=mp3&quality=high`);
      // The signed URL is free to fetch; never append to its query string (the signature covers it).
      const file = await f(r.url, { signal: AbortSignal.timeout(120_000) });
      if (!file.ok) throw failure(file.status, "The licensed file could not be fetched");
      return { bytes: Buffer.from(await file.arrayBuffer()), mimeType: "audio/mpeg" };
    },
    async waveform(id, bars) {
      const [t] = await rawTracks([id]);
      if (!t?.waveformUrl) return null;
      const res = await f(t.waveformUrl, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) return null;
      const json = (await res.json()) as { data?: number[] };
      return json.data?.length ? peaksFromWaveform(json.data, bars) : null;
    },
    async highlight(id, secs) {
      const d = Math.min(60, Math.max(5, Math.round(secs)));
      const r = await call<{ highlights?: { from: number; to: number }[] }>(`/v0/tracks/${encodeURIComponent(id)}/highlights?duration=${d}`);
      const h = r.highlights?.[0];
      return h ? { startMs: h.from, endMs: h.to } : null;
    },
    async reportExport({ trackIds, network, userKey }) {
      await call("/v0/usage", { method: "POST", userKey, body: JSON.stringify({ eventType: "EXPORTED", platform: epidemicPlatform(network), trackIds }) });
    },
  };
}

/** Epidemic's platform names; anything else is OTHER rather than a guess. */
export function epidemicPlatform(network: string): string {
  const map: Record<string, string> = { youtube: "YOUTUBE", x: "TWITTER", facebook: "FACEBOOK", instagram: "INSTAGRAM", tiktok: "TIKTOK" };
  return map[network] ?? "OTHER";
}
