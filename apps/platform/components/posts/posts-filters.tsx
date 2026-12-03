import Link from "next/link";
import { workspacePath } from "@/lib/nav";
import { GROUP_LABEL, POST_GROUPS, type PostGroup } from "@/lib/posts/groups";
import type { PostList } from "@/lib/posts/list";

type Props = { workspaceId: string; group: PostGroup | null; q: string; assetId: string | null; counts: PostList["counts"] };

export const postsHref = (workspaceId: string, p: { group?: PostGroup | null; q?: string; page?: number; assetId?: string | null }) => {
  const sp = new URLSearchParams();
  if (p.assetId) sp.set("asset", p.assetId);
  if (p.group) sp.set("status", p.group);
  if (p.q) sp.set("q", p.q);
  if (p.page && p.page > 1) sp.set("page", String(p.page));
  const qs = sp.toString();
  return workspacePath(workspaceId, `posts${qs ? `?${qs}` : ""}`);
};

const pill = (on: boolean) => `inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold ${on ? "bg-base-content text-base-100" : "border border-base-300 hover:border-base-content"}`;

/** Status filters are links, so a filtered list is a URL you can share or go back to. */
export function PostsFilters({ workspaceId, group, q, assetId, counts }: Props) {
  const tabs: { key: PostGroup | null; label: string; n: number }[] = [{ key: null, label: "All", n: counts.all }, ...POST_GROUPS.map((g) => ({ key: g, label: GROUP_LABEL[g], n: counts[g] }))];
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <nav aria-label="Filter by status" className="relative flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <Link key={t.label} href={postsHref(workspaceId, { group: t.key, q, assetId })} aria-current={t.key === group ? "page" : undefined} className={`shrink-0 ${pill(t.key === group)}`}>
            {t.label} <span className="font-medium opacity-75">{t.n}</span>
          </Link>
        ))}
      </nav>
      <form action={workspacePath(workspaceId, "posts")} role="search" className="md:w-72">
        {group && <input type="hidden" name="status" value={group} />}
        {assetId && <input type="hidden" name="asset" value={assetId} />}
        <label htmlFor="posts-q" className="sr-only">Search posts</label>
        <input id="posts-q" name="q" type="search" defaultValue={q} placeholder="Search posts" className="input w-full" />
      </form>
    </div>
  );
}

export function PostsPager({ workspaceId, group, q, assetId, page, pages }: Omit<Props, "counts"> & { page: number; pages: number }) {
  if (pages <= 1) return null;
  const cls = (on: boolean, cur = false) => `inline-flex h-9 min-w-9 items-center justify-center rounded-field px-2 text-sm ${cur ? "bg-base-content text-base-100" : "border border-base-300"} ${on ? "" : "pointer-events-none opacity-40"}`;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).slice(Math.max(0, page - 3), page + 2);
  return (
    <nav aria-label="Pages" className="flex items-center justify-end gap-1">
      <Link href={postsHref(workspaceId, { group, q, assetId, page: page - 1 })} className={cls(page > 1)} aria-label="Previous page">‹</Link>
      {nums.map((p) => <Link key={p} href={postsHref(workspaceId, { group, q, assetId, page: p })} className={cls(true, p === page)} aria-current={p === page ? "page" : undefined}>{p}</Link>)}
      <Link href={postsHref(workspaceId, { group, q, assetId, page: page + 1 })} className={cls(page < pages)} aria-label="Next page">›</Link>
    </nav>
  );
}
