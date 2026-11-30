import { describe, expect, it } from "vitest";
import { isStaleBuildError, liveRelease, markUpdate, updateStore } from "./release";

describe("isStaleBuildError", () => {
  it("knows a Server Action id from a build that is gone", () => {
    expect(isStaleBuildError(new Error('Server Action "abc123" was not found on the server. \nRead more: https://nextjs.org/docs/messages/failed-to-find-server-action'))).toBe(true);
  });

  it("knows a JS chunk that is gone", () => {
    const e = new Error("Loading chunk 4821 failed.");
    e.name = "ChunkLoadError";
    expect(isStaleBuildError(e)).toBe(true);
    expect(isStaleBuildError(new TypeError("Failed to fetch dynamically imported module: /_next/static/chunks/x.js"))).toBe(true);
  });

  it("leaves every other failure to the error boundary", () => {
    expect(isStaleBuildError(new Error("duplicate key value violates unique constraint"))).toBe(false);
    expect(isStaleBuildError("not found")).toBe(false);
    expect(isStaleBuildError(null)).toBe(false);
  });
});

describe("liveRelease", () => {
  it("reads the release, and nothing else", () => {
    expect(liveRelease({ release: "635b634" })).toBe("635b634");
    expect(liveRelease({ release: null })).toBeNull();
    expect(liveRelease({ release: "" })).toBeNull();
    expect(liveRelease(null)).toBeNull();
    expect(liveRelease("<html>")).toBeNull();
  });
});

describe("markUpdate", () => {
  it("lets failed outrank new, and re-signals every failed action", () => {
    const seen: unknown[] = [];
    const off = updateStore.subscribe(() => seen.push(updateStore.get()));
    markUpdate("new");
    markUpdate("new");
    expect(seen).toEqual([{ kind: "new", seq: 1 }]);
    markUpdate("failed");
    markUpdate("new");
    markUpdate("failed");
    expect(seen).toEqual([{ kind: "new", seq: 1 }, { kind: "failed", seq: 2 }, { kind: "failed", seq: 3 }]);
    off();
  });
});
