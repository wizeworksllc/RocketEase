import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RecipientNotice, recipientVisitor } from "@/components/reports/recipient-notice";
import { confirmExternalRecipient, lookupConfirmation } from "@/lib/reports/verify";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Confirm report emails", robots: { index: false, follow: false } };

const STOP_NOTE = "Every report email has a link to stop them.";

/** Double opt-in landing page. Opening it changes nothing: mail scanners open links, people press buttons. */
export default async function ConfirmRecipientPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const state = (await recipientVisitor("confirm")).allowed ? await lookupConfirmation(token) : ({ status: "invalid" } as const);

  async function confirm() {
    "use server";
    const v = await recipientVisitor("confirm");
    if (v.allowed) await confirmExternalRecipient(token, v);
    redirect(`/r/confirm/${token}`);
  }

  if (state.status === "pending") {
    const body = `${state.email} was invited to get scheduled reports for ${state.workspaceName}. Nothing is sent until you say yes. ${STOP_NOTE}`;
    return <RecipientNotice title={`Get reports for ${state.workspaceName}?`} body={body} action={confirm} label="Yes, send me these reports" />;
  }
  if (state.status === "confirmed") return <RecipientNotice title="You’re confirmed" body={`${state.email} will get scheduled reports for ${state.workspaceName}. ${STOP_NOTE}`} />;
  if (state.status === "expired") return <RecipientNotice title="This confirmation expired" body="Confirmation links last seven days. Ask whoever invited you to send a new one." />;
  return <RecipientNotice title="This link isn’t valid" body="It may have been cut off when it was copied, or the invite was removed. Nothing has been sent to you." />;
}
