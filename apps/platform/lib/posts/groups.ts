/*
 * The Posts page's status filters. Every content status belongs to exactly one
 * group, so the "All" count is the sum of the others. Pure: the page, the list
 * query and the tests share it.
 */
import type { ContentStatus } from "@/db/schema/content";

export const POST_GROUPS = ["drafts", "review", "scheduled", "published", "failed"] as const;
export type PostGroup = (typeof POST_GROUPS)[number];

export const GROUP_STATUSES: Record<PostGroup, ContentStatus[]> = {
  drafts: ["idea", "draft", "changes_requested", "canceled"],
  review: ["in_review", "approved"],
  scheduled: ["scheduled", "publishing"],
  published: ["published", "partially_published"],
  failed: ["failed"],
};

export const GROUP_LABEL: Record<PostGroup, string> = { drafts: "Drafts", review: "In review", scheduled: "Scheduled", published: "Published", failed: "Failed" };

export const isPostGroup = (v: string | undefined): v is PostGroup => POST_GROUPS.includes(v as PostGroup);

export function groupOf(status: string): PostGroup {
  return POST_GROUPS.find((g) => (GROUP_STATUSES[g] as string[]).includes(status)) ?? "drafts";
}

/** A post that can still change opens in Create; one that went out opens its page. */
export function postHref(status: string, id: string): string {
  return groupOf(status) === "published" || status === "publishing" ? `posts/${id}` : `create?item=${id}`;
}

/** "2 images", "1 video", "None": what a post carries, by kind. */
export function mediaSummary(kinds: string[]): string {
  if (!kinds.length) return "None";
  const n = (k: string) => kinds.filter((x) => x === k).length;
  const parts = [["image", "image", "images"], ["video", "video", "videos"]].flatMap(([k, one, many]) => (n(k) ? [`${n(k)} ${n(k) === 1 ? one : many}`] : []));
  const other = kinds.length - n("image") - n("video");
  if (other) parts.push(`${other} ${other === 1 ? "file" : "files"}`);
  return parts.join(", ");
}
