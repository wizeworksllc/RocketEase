import type { Metadata } from "next";
import Link from "next/link";
import { and, eq, isNull } from "drizzle-orm";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import { AppPage, PageHeader } from "@/components/page-frame";
import { PostsFilters, PostsPager, postsHref } from "@/components/posts/posts-filters";
import { PostsList } from "@/components/posts/posts-list";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { hasCapability, requireWorkspace } from "@/lib/session";
import { workspacePath } from "@/lib/nav";
import { GROUP_LABEL, isPostGroup } from "@/lib/posts/groups";
import { listPosts } from "@/lib/posts/list";

export const metadata: Metadata = { title: "Posts" };

type SP = { status?: string; q?: string; page?: string; asset?: string };

/** "Posts with this file", from Media. An id outside this workspace filters nothing. */
async function fileFilter(workspaceId: string, id: string | undefined) {
  if (!id) return null;
  const [row] = await db.select({ id: asset.id, fileName: asset.fileName }).from(asset).where(and(eq(asset.id, id), eq(asset.workspaceId, workspaceId), isNull(asset.deletedAt)));
  return row ?? null;
}

function FileBanner({ workspaceId, fileName, group, q }: { workspaceId: string; fileName: string; group: ReturnType<typeof readGroup>; q: string }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-box border border-base-300 px-4 py-2.5 text-sm">
      <span>Posts that use <span className="font-semibold">{fileName}</span></span>
      <Link href={postsHref(workspaceId, { group, q })} className="font-semibold hover:underline">Show all posts</Link>
    </p>
  );
}

const readGroup = (s: string | undefined) => (isPostGroup(s) ? s : null);

export default async function PostsPage({ params, searchParams }: { params: Promise<{ workspaceId: string }>; searchParams: Promise<SP> }) {
  const { workspaceId } = await params;
  const sp = await searchParams;
  const ctx = await requireWorkspace(workspaceId);
  const group = readGroup(sp.status);
  const q = (sp.q ?? "").slice(0, 200);
  const page = Math.max(1, Math.floor(Number(sp.page) || 1));
  const file = await fileFilter(workspaceId, sp.asset);
  const assetId = file?.id ?? null;
  const list = await listPosts({ workspaceId, group, q, page, assetId });
  const emptyText = q ? "No posts match this search. Try other words, or pick All." : file ? "No post uses this file yet." : group ? `No ${GROUP_LABEL[group].toLowerCase()} posts.` : "No posts yet. Create one and it shows here.";

  return (
    <AppPage>
      <PageHeader
        title="Posts"
        description="Every post in this workspace: drafts, scheduled, published and failed."
        actions={hasCapability(ctx.workspace, "content.create") ? <Link href={workspacePath(workspaceId, "create")} className={buttonClasses({ color: "primary" })}>+ Create post</Link> : undefined}
      />
      <div className="mt-6 flex flex-col gap-4">
        {file && <FileBanner workspaceId={workspaceId} fileName={file.fileName} group={group} q={q} />}
        <PostsFilters workspaceId={workspaceId} group={group} q={q} assetId={assetId} counts={list.counts} />
        <PostsList rows={list.rows} workspaceId={workspaceId} tz={ctx.workspace.timezone} emptyText={emptyText} />
        <PostsPager workspaceId={workspaceId} group={group} q={q} assetId={assetId} page={Math.min(page, list.pages)} pages={list.pages} />
      </div>
    </AppPage>
  );
}
