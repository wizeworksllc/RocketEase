/*
 * The preview is what publishing sends. A small JPEG/WebP is sent as-is; anything else
 * (PNG, GIF, HEIC…) still gets a WebP preview, because TikTok takes only JPEG or WebP
 * (content-posting-api-reference-photo-post) and refused a 748px PNG on 2026-11-28.
 */
export const sendsOriginal = (format: string | undefined, width: number | undefined, max: number) =>
  Boolean(width && width <= max && (format === "jpeg" || format === "webp"));
