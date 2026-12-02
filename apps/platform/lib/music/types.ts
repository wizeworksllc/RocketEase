/*
 * The music catalogue contract. One vendor today (Epidemic Sound) and a mock with
 * real, decodable audio; picking one is configuration, never code (lib/music/index.ts).
 *
 * Client-safe: types and the error only.
 */

export type MusicTrack = {
  /** The vendor's id. Stored on the post; titles are re-read, never trusted from a draft. */
  id: string;
  title: string;
  artists: string[];
  lengthSeconds: number;
  bpm: number | null;
  moods: string[];
  genres: string[];
  hasVocals: boolean;
  coverUrl: string | null;
};

export type MusicMood = { id: string; name: string };

export type MusicSearch = {
  term?: string;
  moodId?: string;
  /** Only tracks with no vocals. */
  instrumental?: boolean;
  offset?: number;
  limit?: number;
};

export type MusicPage = { tracks: MusicTrack[]; nextOffset: number | null };

/** Where in a track the best `seconds` sit, in ms from the start. */
export type MusicHighlight = { startMs: number; endMs: number };

export type MusicCatalog = {
  /** The vendor's key, stored with every choice so a later vendor swap can tell old ids apart. */
  key: string;
  label: string;
  /** What one charged call costs in the vendor's own credits, where it bills that way. */
  credits?: { preview: number; download: number };
  search(q: MusicSearch): Promise<MusicPage>;
  moods(): Promise<MusicMood[]>;
  /** Metadata for chosen tracks. Free on every vendor we use; never charged. */
  tracks(ids: string[]): Promise<MusicTrack[]>;
  /** A playable URL for the browser and when it stops working. Charged on Epidemic. */
  preview(id: string): Promise<{ url: string; expiresAt: Date }>;
  /** The licensed file's bytes, for mixing. Charged on Epidemic — store the result. */
  download(id: string): Promise<{ bytes: Buffer; mimeType: string }>;
  /** Peaks normalised to 0–1, `bars` long; null when the vendor has none. */
  waveform(id: string, bars: number): Promise<number[] | null>;
  highlight(id: string, seconds: number): Promise<MusicHighlight | null>;
  /** Tell the vendor a track went out (licensing and billing). Optional by vendor. */
  reportExport?(input: { trackIds: string[]; network: string; userKey: string }): Promise<void>;
};

export type MusicErrorCategory = "out_of_credits" | "rate_limit" | "not_found" | "unconfigured" | "unavailable";

export class MusicError extends Error {
  constructor(message: string, readonly category: MusicErrorCategory) {
    super(message);
    this.name = "MusicError";
  }
}

/** What a person reads when the catalogue says no. Never an empty list pretending to be a result. */
export function musicErrorText(e: unknown): string {
  if (!(e instanceof MusicError)) return "The music library didn't answer. Try again in a minute.";
  if (e.category === "out_of_credits") return "Music is paused: the music test allowance is used up.";
  if (e.category === "rate_limit") return "The music library is busy. Try again in a minute.";
  if (e.category === "not_found") return "That track is no longer in the library.";
  if (e.category === "unconfigured") return "The music library isn't set up on this server.";
  return e.message;
}
