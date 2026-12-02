/*
 * When the composer may write. A new post has no row until a person puts
 * something in it; channel picks and network settings that panels fill in on
 * their own wait for that, so opening Create never makes an empty draft.
 */
import type { DraftInput } from "@/lib/actions/content";
import type { ComposerItem } from "./types";

type Saveable = Pick<DraftInput, "title" | "sharedText" | "sharedAssetIds" | "link" | "channelIds">;

/** Something a person wrote or added: text, media, a link, or their own title. */
export function hasContent(input: Saveable, item: Pick<ComposerItem, "title">): boolean {
  return Boolean(input.sharedText?.trim() || input.sharedAssetIds?.length || input.link?.trim() || (input.title ?? "") !== item.title);
}

/** First render: a saved post with no variants stores its default channels; a new post saves only with content. */
export function saveOnOpen(input: Saveable, item: Pick<ComposerItem, "saved" | "title" | "channelIds">): boolean {
  if (!item.saved) return hasContent(input, item);
  return item.channelIds.length === 0 && Boolean(input.channelIds?.length);
}

/** Any later change: a saved post always saves; a new one only once it has content. */
export const saveOnChange = (input: Saveable, item: Pick<ComposerItem, "title">, stored: boolean) => stored || hasContent(input, item);
