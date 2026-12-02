import { describe, expect, test } from "vitest";
import { CONTENT_STATUSES } from "@/db/schema/content";
import { GROUP_STATUSES, POST_GROUPS, groupOf, mediaSummary, postHref } from "./groups";

describe("post groups", () => {
  test("every status is in exactly one group, so All is the sum of the rest", () => {
    for (const s of CONTENT_STATUSES) expect(POST_GROUPS.filter((g) => GROUP_STATUSES[g].includes(s))).toHaveLength(1);
  });

  test("a post that went out opens its page; one that can change opens in Create", () => {
    expect(postHref("published", "p1")).toBe("posts/p1");
    expect(postHref("partially_published", "p1")).toBe("posts/p1");
    expect(postHref("publishing", "p1")).toBe("posts/p1");
    expect(postHref("draft", "p1")).toBe("create?item=p1");
    expect(postHref("failed", "p1")).toBe("create?item=p1");
    expect(groupOf("in_review")).toBe("review");
  });

  test("media is counted by kind", () => {
    expect(mediaSummary([])).toBe("None");
    expect(mediaSummary(["image"])).toBe("1 image");
    expect(mediaSummary(["image", "image", "video", "document"])).toBe("2 images, 1 video, 1 file");
  });
});
