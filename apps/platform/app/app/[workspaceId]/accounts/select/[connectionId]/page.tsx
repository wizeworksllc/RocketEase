import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppPage, PageHeader } from "@/components/page-frame";
import { ChannelSelectForm } from "@/components/channel-select-form";
import { channelChoices, safeNext } from "@/lib/connections/channel-choices";
import { requireCapability } from "@/lib/session";
import { workspacePath } from "@/lib/nav";

export const metadata: Metadata = { title: "Choose accounts" };

export default async function SelectChannelsPage({ params, searchParams }: { params: Promise<{ workspaceId: string; connectionId: string }>; searchParams: Promise<{ next?: string }> }) {
  const [{ workspaceId, connectionId }, sp] = await Promise.all([params, searchParams]);
  const next = safeNext(sp.next);
  // Onboarding keeps its own frame: the full app shell mid-setup reads as "setup is over".
  if (next?.startsWith("/onboarding")) redirect(`/onboarding/select/${connectionId}?workspace=${workspaceId}&next=${encodeURIComponent(next)}`);
  const ctx = await requireCapability(workspaceId, "channels.manage");
  const data = await channelChoices(workspaceId, connectionId);
  if (!data) redirect(workspacePath(workspaceId, "accounts"));
  return (
    <AppPage>
      <PageHeader
        title={`Choose accounts for ${ctx.workspace.name}`}
        description={`${data.providerName} · signed in as ${data.signedInAs}. Only the accounts you pick join this workspace.`}
      />
      <ChannelSelectForm workspaceId={workspaceId} connectionId={data.connectionId} next={next} error={data.error} channels={data.channels} />
    </AppPage>
  );
}
