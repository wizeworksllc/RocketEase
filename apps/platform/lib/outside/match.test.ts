import { describe, expect, it } from "vitest";
import type { RecentPost } from "@rocketease/providers";
import { foundTitle, sortListed } from "./match";

const post = (remoteId: string, text: string, publishedAt = "2026-12-16T14:26:00Z"): RecentPost => ({ remoteId, text, publishedAt, format: "video", facts: [] });

describe("sorting listed posts", () => {
  it("skips posts we know, imports the rest", () => {
    const r = sortListed([post("1", "ours"), post("2", "from the phone")], new Set(["1"]), []);
    expect(r.known.map((p) => p.remoteId)).toEqual(["1"]);
    expect(r.fresh.map((p) => p.remoteId)).toEqual(["2"]);
  });

  it("claims our Only-me post by caption and time instead of importing it twice", () => {
    const ours = [{ variantId: "v1", remoteId: "v_pub_file~v2.9", publishedAt: new Date("2026-12-16T14:20:00Z"), text: "Launch  day\nsee you" }];
    const r = sortListed([post("730", "launch day see you")], new Set(), ours);
    expect(r.claims).toEqual([{ variantId: "v1", oldRemoteId: "v_pub_file~v2.9", post: expect.objectContaining({ remoteId: "730" }) }]);
    expect(r.fresh).toEqual([]);
  });

  it("does not claim across a long gap, an empty caption, or twice", () => {
    const ours = [{ variantId: "v1", remoteId: "p_pub_url~1", publishedAt: new Date("2026-12-16T12:00:00Z"), text: "same" }];
    expect(sortListed([post("1", "same")], new Set(), ours).fresh).toHaveLength(1);
    const now = [{ ...ours[0], publishedAt: new Date("2026-12-16T14:26:00Z"), text: "" }];
    expect(sortListed([post("1", "")], new Set(), now).fresh).toHaveLength(1);
    const twice = [{ ...ours[0], publishedAt: new Date("2026-12-16T14:26:00Z") }];
    const r = sortListed([post("1", "same"), post("2", "same")], new Set(), twice);
    expect([r.claims.length, r.fresh.length]).toEqual([1, 1]);
  });

  it("titles a found post from its first line", () => {
    expect(foundTitle({ text: "Hello there\nmore" })).toBe("Hello there");
    expect(foundTitle({ text: "" })).toBe("Untitled post");
    expect(foundTitle({ title: "Own title", text: "x" })).toBe("Own title");
  });
});
