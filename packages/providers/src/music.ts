/*
 * The music a NETWORK adds itself, as opposed to music we mix into the file.
 * Every yes cites the document behind it; every network not listed adds nothing.
 * Client-safe: Create reads the same table the adapters do.
 */
import type { Network, PublishFormat } from "./types";

/** One sound from a network's own library. */
export type NetworkSound = {
  id: string;
  title: string;
  artist: string | null;
  durationMs: number | null;
  coverUrl: string | null;
  /** A temporary playable URL, when the network gives one. */
  previewUrl: string | null;
};

/** What travels to the adapter at publish time. */
export type NetworkMusic =
  | { kind: "sound"; soundId: string; musicVolume: number; videoVolume: number }
  /** The network picks a song itself (TikTok photo posts). */
  | { kind: "auto" };

export type NetworkMusicSupport = {
  /** The network's own library can be searched and one sound attached. */
  sounds?: { formats: PublishFormat[]; source: string; note: string };
  /** The network adds a song it picks, on photo posts. */
  autoOnPhotos?: { source: string; note: string };
};

export const NETWORK_MUSIC: Partial<Record<Network, NetworkMusicSupport>> = {
  instagram: {
    sounds: {
      formats: ["video", "reel"],
      source: "https://developers.facebook.com/docs/instagram-platform/content-publishing/audio-api",
      note: "Reels only: GET /ig_audio to search, audio_configuration on the REELS container. Needs Facebook Login. No start point; volumes 1–100.",
    },
  },
  tiktok: {
    autoOnPhotos: {
      source: "https://developers.tiktok.com/doc/content-posting-api-reference-photo-post",
      note: "post_info.auto_add_music, DIRECT_POST only. TikTok picks the song; the person can change it in TikTok.",
    },
  },
  // The local demo network, so the whole loop runs without a real account.
  mock: {
    sounds: { formats: ["video", "reel"], source: "packages/providers/src/mock", note: "Demo sounds; the demo network records what it was sent." },
    autoOnPhotos: { source: "packages/providers/src/mock", note: "Demo: records that a song was asked for." },
  },
};

export const soundsOn = (network: Network, format: PublishFormat) => Boolean(NETWORK_MUSIC[network]?.sounds?.formats.includes(format));
export const autoMusicOn = (network: Network) => Boolean(NETWORK_MUSIC[network]?.autoOnPhotos);

/** Our 0–100 (0 = off) onto a network's 1–100: the networks have no "off". */
export const networkVolume = (percent: number) => Math.min(100, Math.max(1, Math.round(percent)));
