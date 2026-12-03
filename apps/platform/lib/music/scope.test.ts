import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadCostUsd, downloadScope, sharedDownloads } from "./scope";

afterEach(() => vi.unstubAllEnvs());

describe("song reuse", () => {
  it("shares one download with every customer unless told not to", () => {
    expect(sharedDownloads()).toBe(true);
    expect(downloadScope("org-1")).toBe("");
    vi.stubEnv("MUSIC_SHARED_DOWNLOADS", "false");
    expect(downloadScope("org-1")).toBe("org-1");
    expect(downloadScope(null)).toBe("");
  });

  it("records a song's price only when one is set", () => {
    expect(downloadCostUsd()).toBeNull();
    vi.stubEnv("MUSIC_DOWNLOAD_COST_USD", "0.5");
    expect(downloadCostUsd()).toBe(0.5);
    vi.stubEnv("MUSIC_DOWNLOAD_COST_USD", "abc");
    expect(downloadCostUsd()).toBeNull();
  });
});
