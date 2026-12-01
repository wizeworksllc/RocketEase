import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import { AppPage, PageHeader } from "@/components/page-frame";
import { FaceList } from "@/components/make/faces/face-list";
import { PortraitMaker } from "@/components/make/faces/portrait-maker";
import { AddFaceDialog } from "@/components/make/talking/add-face-dialog";
import { workspacePath } from "@/lib/nav";
import { loadPresenters } from "./load";

export const metadata: Metadata = { title: "Faces" };

export default async function FacesPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const data = await loadPresenters(workspaceId);
  // Outside the beta the route is absent, not locked.
  if (!data) notFound();
  const back = <Link href={workspacePath(workspaceId, "create/make/talking")} className={buttonClasses({ color: "neutral", variant: "outline" })}>Make a video</Link>;
  return (
    <AppPage>
      <PageHeader title="Faces" description="The faces that say your scripts. Ready-made faces are made by AI and show nobody real. A real person needs their signed release." actions={back} />
      <div className="mt-6 flex flex-col gap-4">
        <section className="rounded-box border border-base-300 p-5" aria-label="Your faces">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Your faces</h2>
            <AddFaceDialog workspaceId={workspaceId} isOwner={data.isOwner} disabled={false} compact />
          </div>
          <FaceList data={data} />
          {data.retired.length > 0 && <p className="mt-3 text-xs text-secondary">Retired: {data.retired.map((r) => r.label).join(", ")}.</p>}
        </section>
        <PortraitMaker data={data} />
      </div>
    </AppPage>
  );
}
