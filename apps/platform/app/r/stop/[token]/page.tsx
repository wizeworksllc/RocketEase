import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RecipientNotice, recipientVisitor } from "@/components/reports/recipient-notice";
import { lookupStop, stopExternalRecipient } from "@/lib/reports/verify";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Stop report emails", robots: { index: false, follow: false } };

/** The link at the foot of every client report email. Opening it changes nothing; the button stops them. */
export default async function StopRecipientPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const state = (await recipientVisitor("stop")).allowed ? await lookupStop(token) : ({ status: "invalid" } as const);

  async function stop() {
    "use server";
    const v = await recipientVisitor("stop");
    if (v.allowed) await stopExternalRecipient(token, v);
    redirect(`/r/stop/${token}`);
  }

  if (state.status === "receiving") {
    const body = `${state.email} gets scheduled reports for ${state.workspaceName}. Stop them and nothing more is sent. To get them again later, ask for a new invite.`;
    return <RecipientNotice title={`Stop reports for ${state.workspaceName}?`} body={body} action={stop} label="Stop these reports" />;
  }
  if (state.status === "stopped") return <RecipientNotice title="You’re off the list" body={`${state.email} will not get reports for ${state.workspaceName} again. To get them again, ask whoever sent them for a new invite.`} />;
  return <RecipientNotice title="This link isn’t valid" body="It may have been cut off when it was copied. Ask whoever sends you these reports to remove you." />;
}
