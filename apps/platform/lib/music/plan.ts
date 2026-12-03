/*
 * What a post's music DOES on one network — the one answer Create's "Music on
 * each network" list, validation and the publish worker all read. Client-safe.
 *
 *   library + a video   → we mix it into the video
 *   library + photos    → we make the photos a short video with the music (M15.4),
 *                          where the network takes video; elsewhere the photos go alone
 *   network sound       → that network adds it (Instagram Reels)
 *   network picks       → the network adds a song it picks (TikTok photo posts)
 */
import { autoMusicOn, soundsOn, type Network, type PublishFormat } from "@rocketease/providers/client";
import type { MusicChoice } from "./choice";

export type MusicTarget = {
  network: string;
  /** The variant's format; for a photos → video mix it changes at publish. */
  format: PublishFormat;
  /** What the channel accepts right now. */
  formats: PublishFormat[];
  hasVideo: boolean;
  photoCount: number;
  /** Sent to the network's drafts (TikTok inbox): network-added music needs a direct post. */
  draft?: boolean;
};

export type MusicPlan =
  | { kind: "mix_video" }
  | { kind: "mix_photos"; format: PublishFormat }
  | { kind: "network_sound" }
  | { kind: "network_auto" }
  | { kind: "none"; reason: string };

const none = (reason: string): MusicPlan => ({ kind: "none", reason });

/** The format a photos-made video goes out as, or null when the channel takes no video. */
export const videoFormatFor = (formats: PublishFormat[]): PublishFormat | null => (formats.includes("video") ? "video" : formats.includes("reel") ? "reel" : null);

export function planMusic(choice: MusicChoice | null, t: MusicTarget): MusicPlan {
  if (!choice) return none("No music.");
  if (choice.kind === "library") {
    if (t.hasVideo) return { kind: "mix_video" };
    if (!t.photoCount) return none("Music needs a video or photos.");
    const format = videoFormatFor(t.formats);
    return format ? { kind: "mix_photos", format } : none("This network takes no video, so the photos go alone.");
  }
  if (choice.kind === "network_sound") {
    if (choice.network !== t.network) return none("The sound belongs to another network.");
    if (!t.hasVideo || !soundsOn(t.network as Network, t.format)) return none("The sound plays on Reels only, so it needs one video.");
    return { kind: "network_sound" };
  }
  if (!autoMusicOn(t.network as Network)) return none("No music.");
  if (t.hasVideo) return none("The network adds a song to photo posts only.");
  if (t.draft) return none("A draft can't ask the network for a song.");
  return { kind: "network_auto" };
}
