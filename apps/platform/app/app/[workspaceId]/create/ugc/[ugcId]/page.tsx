import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UgcEditor } from "@/components/ugc/editor";
import { loadUgcEditor } from "./load";

export const metadata: Metadata = { title: "UGC video" };

export default async function UgcEditorPage({ params }: { params: Promise<{ workspaceId: string; ugcId: string }> }) {
  const { workspaceId, ugcId } = await params;
  const loaded = await loadUgcEditor(workspaceId, ugcId);
  // Outside the beta the route is absent, not locked; a missing video is a 404.
  if (loaded.kind !== "ok") notFound();
  return <UgcEditor data={loaded.data} />;
}
