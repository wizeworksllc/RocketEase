/*
 * Talking videos (M12.8): every "Person talking" video made here, newest
 * first. Beta-gated: outside the beta the route is absent, not locked.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ugcVideo } from "@/db/schema/ugc";
import { AppPage, PageEmpty, PageHeader } from "@/components/page-frame";
import { workspacePath } from "@/lib/nav";
import { hasFeature } from "@/lib/features";
import { requireWorkspace } from "@/lib/session";
import { formatInZone } from "@/lib/time";

export const metadata: Metadata = { title: "Talking videos" };

const STATE = { draft: "○ Not made yet", rendering: "◌ Being made", ready: "✓ Made", failed: "! Stopped" } as const;

export default async function UgcListPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const ctx = await requireWorkspace(workspaceId);
  if (!(await hasFeature(ctx.workspace.organizationId, "media.generation"))) notFound();
  const rows = await db.select().from(ugcVideo).where(eq(ugcVideo.workspaceId, workspaceId)).orderBy(desc(ugcVideo.updatedAt)).limit(100);
  const faces = <Link href={workspacePath(workspaceId, "create/make/faces")} className={buttonClasses({ color: "neutral", variant: "outline" })}>Faces</Link>;
  const make = <Link href={workspacePath(workspaceId, "create/make/talking")} className={buttonClasses({ color: "primary" })}>New video</Link>;

  return (
    <AppPage>
      <PageHeader title="Talking videos" description="A face says your script to camera, with your screenshots and clips in between." actions={<>{faces}{make}</>} />
      {rows.length === 0 ? (
        <PageEmpty title="No talking videos yet" description="Say what you are promoting, pick a ready-made face, and make it. Changing one line later only makes that line again." primary={{ label: "Make a video", href: workspacePath(workspaceId, "create/make/talking") }} />
      ) : (
        <ul className="mt-6 divide-y divide-base-300 rounded-box border border-base-300">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={workspacePath(workspaceId, `create/make/talking/${r.id}`)} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-base-200">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{r.title}</span>
                  <span className="text-xs text-secondary">{r.lines.length} {r.lines.length === 1 ? "line" : "lines"} · updated {formatInZone(r.updatedAt, ctx.workspace.timezone)}</span>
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
