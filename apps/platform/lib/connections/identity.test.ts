import { describe, expect, it } from "vitest";
import { matchingChannels } from "./identity";

const chans = [
  { id: "a", handle: "@wize.works", name: "WizeWorks" },
  { id: "b", handle: null, name: "Other" },
];

describe("matching a second sign-in to a connected account", () => {
  it("matches on username, ignoring the @ and letter case", () => {
    expect(matchingChannels({ username: "Wize.Works", displayName: "Anything" }, chans).map((c) => c.id)).toEqual(["a"]);
  });

  it("refuses a different username even when the display name matches", () => {
    expect(matchingChannels({ username: "someone.else", displayName: "WizeWorks" }, chans)).toEqual([]);
  });

  it("falls back to the display name only when TikTok gave no username", () => {
    expect(matchingChannels({ displayName: "wizeworks" }, chans).map((c) => c.id)).toEqual(["a"]);
  });

  it("matches nothing when TikTok gave neither", () => {
    expect(matchingChannels({}, chans)).toEqual([]);
  });
});
