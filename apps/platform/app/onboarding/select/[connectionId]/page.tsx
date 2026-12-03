import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ChannelSelectForm } from "@/components/channel-select-form";
import { OnboardingFrame, StepIntro } from "@/components/onboarding/frame";
import { PlugIcon } from "@/components/shell/icons";
import { channelChoices, safeNext } from "@/lib/connections/channel-choices";
import { requireCapability } from "@/lib/session";
import { workspacePath } from "@/lib/nav";

export const metadata: Metadata = { title: "Choose accounts" };

/** "Choose accounts" during setup: the same form as the app, inside the onboarding frame. */
export default async function OnboardingSelectPage({ params, searchParams }: { params: Promise<{ connectionId: string }>; searchParams: Promise<{ workspace?: string; next?: string }> }) {
  const [{ connectionId }, sp] = await Promise.all([params, searchParams]);
  if (!sp.workspace) redirect("/onboarding");
  const ctx = await requireCapability(sp.workspace, "channels.manage");
  const back = `/onboarding?step=connect&workspace=${ctx.workspace.id}`;
  const data = await channelChoices(ctx.workspace.id, connectionId);
  if (!data) redirect(back);
  return (
    <OnboardingFrame step="connect" exitHref={workspacePath(ctx.workspace.id, "home")}>
      <StepIntro icon={<PlugIcon />} title="Choose accounts" copy={`${data.providerName} · signed in as ${data.signedInAs}. Only the accounts you pick join ${ctx.workspace.name}.`} />
      <ChannelSelectForm workspaceId={ctx.workspace.id} connectionId={data.connectionId} next={safeNext(sp.next) ?? back} error={data.error} channels={data.channels} />
    </OnboardingFrame>
  );
}
