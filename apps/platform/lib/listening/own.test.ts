import { describe, expect, it } from "vitest";
import { normHandle, withoutOwn } from "./own";

const post = (handle: string) => ({ author: { name: handle.replace("@", ""), handle } });

describe("withoutOwn", () => {
  it("drops the workspace's own posts whatever the @ and case", () => {
    const own = new Set([normHandle("@Wize.Works")]);
    expect(withoutOwn([post("@wize.works"), post("@someone.else")], own).map((p) => p.author.handle)).toEqual(["@someone.else"]);
  });
  it("keeps everything when the workspace has no account on that network", () => {
    expect(withoutOwn([post("@a"), post("@b")], new Set())).toHaveLength(2);
  });
});
