/* Client-safe choices for "Make with AI". Kling 4.0 makes 5 s or 10 s clips. */
export const CLIP_SECONDS = [5, 10] as const;
export const SHAPES = [
  { key: "9:16", image: "portrait", label: "9:16", hint: "Reels, Stories, TikTok, Shorts" },
  { key: "1:1", image: "square", label: "1:1", hint: "Feed posts" },
  { key: "16:9", image: "landscape", label: "16:9", hint: "YouTube, link previews" },
] as const;
export type ShapeKey = (typeof SHAPES)[number]["key"];
