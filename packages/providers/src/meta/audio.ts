/*
 * Instagram's own music (developers.facebook.com/docs/instagram-platform/content-publishing/audio-api).
 * Search runs as the person's Facebook Login user token; the chosen sound is attached
 * to a REELS container as `audio_configuration`. The docs spell the cover field two
 * ways (…_uri in search, …_url by id), so both are read.
 */
import type { ChannelDescriptor, Credential, ProviderConfig, PublishRequest } from "../types";
import { networkVolume, type NetworkSound } from "../music";
import { graph } from "./graph";

type IgAudio = {
  audio_id?: string;
  id?: string;
  title?: string;
  display_artist?: string;
  ig_username?: string;
  duration_in_ms?: number;
  cover_artwork_thumbnail_uri?: string;
  cover_artwork_thumbnail_url?: string;
  download_url?: string;
};

export function toSound(a: IgAudio): NetworkSound | null {
  const id = a.audio_id ?? a.id;
  if (!id) return null;
  return {
    id,
    title: a.title?.trim() || "Untitled sound",
    artist: a.display_artist ?? a.ig_username ?? null,
    durationMs: typeof a.duration_in_ms === "number" ? a.duration_in_ms : null,
    coverUrl: a.cover_artwork_thumbnail_uri ?? a.cover_artwork_thumbnail_url ?? null,
    previewUrl: a.download_url ?? null,
  };
}

/** No term = Instagram's trending music for this account. */
export async function searchInstagramSounds(cfg: ProviderConfig, cred: Credential, ch: ChannelDescriptor, term?: string): Promise<NetworkSound[]> {
  const params = { audio_type: "music", user_id: ch.remoteId, search_query: term?.trim() || undefined };
  const res = await graph<{ audio?: IgAudio[] }>("/ig_audio", cfg, cred.accessToken, { params });
  return (res.audio ?? []).map(toSound).filter((s): s is NetworkSound => s !== null);
}

/** The container parameter for a chosen sound; empty when the post has none. */
export function audioParams(req: Pick<PublishRequest, "networkMusic">): Record<string, string> {
  const m = req.networkMusic;
  if (m?.kind !== "sound") return {};
  return { audio_configuration: JSON.stringify({ audio_id: m.soundId, audio_volume: networkVolume(m.musicVolume), video_volume: networkVolume(m.videoVolume) }) };
}
