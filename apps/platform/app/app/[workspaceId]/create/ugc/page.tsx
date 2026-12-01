/*
 * UGC videos (M12.8): a presenter says a script to camera, with cutaways from
 * the library. Beta-gated: outside the beta the route is absent, not locked.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ugcVideo } from "@/db/schema/ugc";
import { AppPage, PageEmpty, PageHeader } from "@/components/page-frame";
import { NewVideoButton } from "@/components/ugc/new-video-button";
import { hasFeature } from "@/lib/features";
import { requireWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "UGC videos" };

const STATE = { draft: "○ Not made yet", rendering: "◌ Being made", ready: "✓ Made", failed: "! Stopped" } as const;

export default async function UgcListPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const ctx = await requireWorkspace(workspaceId);
  if (!(await hasFeature(ctx.workspace.organizationId, "media.generation"))) notFound();
  const rows = await db.select().from(ugcVideo).where(eq(ugcVideo.workspaceId, workspaceId)).orderBy(desc(ugcVideo.updatedAt)).limit(100);
  const presenters = <Link href={`/app/${workspaceId}/create/ugc/presenters`} className={buttonClasses({ color: "neutral", variant: "outline" })}>Presenters</Link>;

  return (
    <AppPage>
      <PageHeader title="UGC videos" description="A presenter says your script to camera, with screenshots and clips from your library in between." actions={<>{presenters}<NewVideoButton workspaceId={workspaceId} /></>} />
      {rows.length === 0 ? (
        <PageEmpty title="No UGC videos yet" description="Start a video, draft the script with AI or write it yourself, pick a presenter, and make it. Each line is a separate take, so changing one line only re-makes that line." secondary={{ label: "Set up a presenter", href: `/app/${workspaceId}/create/ugc/presenters` }} />
      ) : (
        <ul className="mt-6 divide-y divide-base-300 rounded-box border border-base-300">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/app/${workspaceId}/create/ugc/${r.id}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-base-200">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{r.title}</span>
                  <span className="text-xs text-secondary">{r.lines.length} {r.lines.length === 1 ? "line" : "lines"} · updated {r.updatedAt.toISOString().slice(0, 10)}</span>
                </span>
                <span className={`text-xs font-medium ${r.state === "failed" ? "text-error" : r.state === "ready" ? "text-success" : "text-secondary"}`}>{STATE[r.state]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AppPage>
  );
}
