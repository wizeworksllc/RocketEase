import { describe, expect, it } from "vitest";
import { sendsOriginal } from "./preview-rule";

describe("which images publish without a WebP preview", () => {
  it("sends a small JPEG or WebP as-is", () => {
    expect(sendsOriginal("jpeg", 800, 1080)).toBe(true);
    expect(sendsOriginal("webp", 1080, 1080)).toBe(true);
  });

  it("transcodes a small PNG, GIF or HEIC, because TikTok refuses them", () => {
    expect(sendsOriginal("png", 748, 1080)).toBe(false);
    expect(sendsOriginal("gif", 300, 1080)).toBe(false);
    expect(sendsOriginal("heif", 900, 1080)).toBe(false);
  });

  it("transcodes anything wider than the preview", () => {
    expect(sendsOriginal("jpeg", 2542, 1080)).toBe(false);
  });
});
