import { describe, expect, it, vi } from "vitest";

vi.mock("@/db", () => ({ db: {} }));
vi.mock("@/lib/providers", () => ({ getAdapter: () => ({}) }));

import { movedChannel } from "./moved";

const live = [
  { id: "a", handle: "@wizeworks", name: "WizeWorks" },
  { id: "b", handle: null, name: "Other" },
];

describe("a reconnect that returns a new id for a known account", () => {
  it("finds the channel by username and carries the new id", () => {
    expect(movedChannel([{ remoteId: "new", handle: "@WizeWorks" }], live)).toEqual({ channelId: "a", remoteId: "new" });
  });

  it("refuses a different username", () => {
    expect(movedChannel([{ remoteId: "new", handle: "@someone" }], live)).toBeNull();
  });

  it("refuses when the network gave no username", () => {
    expect(movedChannel([{ remoteId: "new", handle: undefined }], live)).toBeNull();
  });

  it("refuses when two channels fit", () => {
    expect(movedChannel([{ remoteId: "new", handle: "@wizeworks" }], [...live, { id: "c", handle: "wizeworks", name: "Copy" }])).toBeNull();
  });
});
