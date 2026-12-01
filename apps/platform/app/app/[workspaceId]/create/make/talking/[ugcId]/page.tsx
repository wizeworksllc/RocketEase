import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TalkingScreen } from "@/components/make/talking/screen";
import { makeKinds } from "@/lib/make/kinds";
import { workspacePath } from "@/lib/nav";
import { requireWorkspace } from "@/lib/session";
import { loadTalking } from "./load";

export const metadata: Metadata = { title: "Make with AI" };

type Props = { params: Promise<{ workspaceId: string; ugcId: string }>; searchParams: Promise<{ edit?: string }> };

export default async function TalkingPage({ params, searchParams }: Props) {
  const { workspaceId, ugcId } = await params;
  const { edit } = await searchParams;
  const loaded = await loadTalking(workspaceId, ugcId);
  // Outside the beta the route is absent, not locked; a missing video is a 404.
  if (loaded.kind !== "ok") notFound();
  const ctx = await requireWorkspace(workspaceId);
  const kinds = await makeKinds(ctx.workspace.organizationId);
  return <TalkingScreen data={loaded.data} editing={edit === "1"} kinds={kinds} base={workspacePath(workspaceId, `create/make/talking/${ugcId}`)} />;
}
