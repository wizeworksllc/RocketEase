import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Composer } from "@/components/composer";
import { MakeStrip } from "@/components/make/entry";
import { requireWorkspace } from "@/lib/session";
import { NoCapability, NoChannels } from "./empty-states";
import { loadComposer, type CreateSearch } from "./load";

export const metadata: Metadata = { title: "Create post" };

export default async function CreatePage({ params, searchParams }: { params: Promise<{ workspaceId: string }>; searchParams: Promise<CreateSearch> }) {
  const { workspaceId } = await params;
  const sp = await searchParams;
  const ctx = await requireWorkspace(workspaceId);
  const r = await loadComposer(ctx, sp, "create");
  if (r.kind === "redirect") redirect(r.to);
  // Media needs no channel to be made, so the door shows above every state.
  const make = <MakeStrip workspaceId={workspaceId} organizationId={ctx.workspace.organizationId} />;
  if (r.kind === "no_capability") return <>{make}<NoCapability workspaceId={workspaceId} /></>;
  if (r.kind === "no_channels") return <>{make}<NoChannels workspaceId={workspaceId} saved={Boolean(sp.item)} /></>;
  return (
    <>
      {/* Arrived with media already attached ("Use in a post"): the door to make some is noise. */}
      {r.props.item.sharedAssetIds.length === 0 && make}
      <Composer {...r.props} />
    </>
  );
}
