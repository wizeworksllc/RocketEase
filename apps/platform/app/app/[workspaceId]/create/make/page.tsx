/*
 * "Make with AI": the one door for every AI picture and video. Picture and
 * Video live here; Person talking has its own page per video.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { KindSwitch } from "@/components/make/kind-switch";
import { MadeResult } from "@/components/make/quick/made-result";
import { QuickMaker } from "@/components/make/quick/quick-maker";
import { makeKinds } from "@/lib/make/kinds";
import { workspacePath } from "@/lib/nav";
import { requireWorkspace } from "@/lib/session";
import { loadQuick } from "./load";

export const metadata: Metadata = { title: "Make with AI" };

type Search = { kind?: string; job?: string; made?: string };

export default async function MakePage({ params, searchParams }: { params: Promise<{ workspaceId: string }>; searchParams: Promise<Search> }) {
  const { workspaceId } = await params;
  const sp = await searchParams;
  const ctx = await requireWorkspace(workspaceId);
  const kinds = await makeKinds(ctx.workspace.organizationId);
  if (kinds.length === 0) notFound();
  // No kind named: the first one offered. Person talking has its own page.
  const kind = (["picture", "video", "talking"] as const).find((k) => k === sp.kind && kinds.includes(k)) ?? kinds[0];
  if (kind === "talking") redirect(workspacePath(workspaceId, "create/make/talking"));
  const data = await loadQuick(workspaceId, kind, sp);
  const showing = Boolean(data.job || data.made.length);
  return (
    <div className="mx-auto flex w-full max-w-360 flex-col gap-6 px-6 py-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <p className="text-sm text-secondary">Create › Make with AI</p>
          <h1 className="app-title">{showing ? (kind === "video" ? "Your clip" : "Your picture") : "Make with AI"}</h1>
          <p className="text-secondary">Say what you are promoting. We make it. Nothing posts until you say so.</p>
        </div>
        {kinds.includes("talking") && <Link href={workspacePath(workspaceId, "create/ugc")} className="inline-block py-1 text-sm underline">Your talking videos</Link>}
      </header>
      {!showing && <KindSwitch workspaceId={workspaceId} current={kind} available={kinds} />}
      {showing ? <MadeResult data={data} /> : <QuickMaker data={data} />}
    </div>
  );
}
