import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import { AppPage, PageHeader } from "@/components/page-frame";
import { LikenessForm } from "@/components/ugc/presenters/likeness-form";
import { PortraitMaker } from "@/components/ugc/presenters/portrait-maker";
import { PresenterList } from "@/components/ugc/presenters/presenter-list";
import { loadPresenters } from "./load";

export const metadata: Metadata = { title: "Presenters" };

export default async function PresentersPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const data = await loadPresenters(workspaceId);
  // Outside the beta the route is absent, not locked.
  if (!data) notFound();
  const back = <Link href={`/app/${workspaceId}/create/ugc`} className={buttonClasses({ color: "neutral", variant: "outline" })}>UGC videos</Link>;
  return (
    <AppPage>
      <PageHeader title="Presenters" description="The faces that say your scripts. A synthetic presenter is a person who does not exist. A real person needs their signed consent." actions={back} />
      <div className="mt-6 flex flex-col gap-4">
        <section className="rounded-box border border-base-300 p-5" aria-label="Your presenters">
          <h2 className="mb-3 text-base font-semibold">Your presenters</h2>
          <PresenterList data={data} />
          {data.retired.length > 0 && <p className="mt-3 text-xs text-secondary">Retired: {data.retired.map((r) => r.label).join(", ")}.</p>}
        </section>
        <PortraitMaker data={data} />
        <section className="rounded-box border border-base-300 p-5" aria-label="Add a real person">
          <h2 className="text-base font-semibold">Add a real person</h2>
          <p className="mt-1 mb-3 text-xs text-secondary">For your own face, or a team member&apos;s. Never use a photo of somebody who has not signed a release.</p>
          <LikenessForm data={data} />
        </section>
      </div>
    </AppPage>
  );
}
