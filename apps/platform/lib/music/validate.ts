/*
 * What the composer and the publish worker both say about a post's music, from
 * inside validateVariant — so every path that publishes reads the same words.
 */
import type { MediaInput, ValidationIssue } from "@rocketease/providers";
import { readMusicChoice } from "./choice";
import { catalogFor } from "./index";

export function musicIssues(settings: Record<string, unknown>, media: Pick<MediaInput, "mimeType">[]): ValidationIssue[] {
  const choice = readMusicChoice(settings);
  if (!choice) return [];
  if (!catalogFor(choice.catalog)) return [{ severity: "error", code: "music_unavailable", message: "The music library isn't set up on this server. Remove the music to post.", field: "media" }];
  if (!media.some((m) => m.mimeType.startsWith("video/"))) {
    return [{ severity: "warning", code: "music_needs_video", message: "Music plays on videos. This post has no video, so it goes out without music.", field: "media" }];
  }
  return [];
}
