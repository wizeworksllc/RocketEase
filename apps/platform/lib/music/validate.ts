/*
 * What the composer and the publish worker both say about a post's music, from
 * inside validateVariant — so every path that publishes reads the same words.
 * The outcome itself comes from lib/music/plan.ts.
 */
import type { MediaInput, ValidationIssue } from "@rocketease/providers";
import { readMusicChoice } from "./choice";
import { catalogFor } from "./index";
import { planMusic, type MusicTarget } from "./plan";

const warn = (code: string, message: string): ValidationIssue => ({ severity: "warning", code, message, field: "media" });

export function musicIssues(settings: Record<string, unknown>, media: Pick<MediaInput, "mimeType">[], target: Omit<MusicTarget, "hasVideo" | "photoCount">): ValidationIssue[] {
  const choice = readMusicChoice(settings);
  if (!choice) return [];
  if (choice.kind === "library" && !catalogFor(choice.catalog)) return [{ severity: "error", code: "music_unavailable", message: "The music library isn't set up on this server. Remove the music to post.", field: "media" }];
  const hasVideo = media.some((m) => m.mimeType.startsWith("video/"));
  const photoCount = media.filter((m) => m.mimeType.startsWith("image/")).length;
  const plan = planMusic(choice, { ...target, hasVideo, photoCount });
  if (plan.kind !== "none") return [];
  // Say it only where the person expected music: another network's sound is not this channel's problem.
  if (choice.kind === "library") return [warn("music_needs_video", `This post goes out without music. ${plan.reason}`)];
  if (choice.kind === "network_sound" && choice.network === target.network) return [warn("music_sound_needs_reel", `This post goes out without music. ${plan.reason}`)];
  if (choice.kind === "network_auto" && target.network === "tiktok") return [warn("music_auto_unavailable", `This post goes out without music. ${plan.reason}`)];
  return [];
}
