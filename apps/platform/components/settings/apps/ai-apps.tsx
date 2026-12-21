"use client";

import Link from "next/link";
import { Button } from "@wizeworks/silicaui-react";
import { EmptyNote } from "@/components/shared/empty-note";
import type { AiAppsData } from "@/lib/oauth/connected";
import { useActionFeedback } from "@/lib/use-action-feedback";
import { AppRow } from "./app-row";

const HEADS = ["App", "Workspaces", "Can do", "Allowed by", "Last used"];

/** Settings › AI apps (images/ai-apps.png): the address to paste, and every app someone allowed. */
export function AiApps({ workspaceId, workspaceName, apiKeysHref, data }: { workspaceId: string; workspaceName: string; apiKeysHref: string; data: AiAppsData }) {
  return (
    <div className="mt-4 flex flex-col gap-5">
      <ConnectBox address={data.address} />
      <section aria-labelledby="apps-h" className="rounded-box border border-base-300 p-6">
        <h3 id="apps-h" className="text-base font-semibold">Connected apps</h3>
        <p className="mt-1 text-sm leading-relaxed text-secondary">
          Each one is a sign-in someone allowed. Ending one stops it at once. What it already made stays, with its audit trail.
          {!data.seesAll && " You see the apps you allowed yourself."}
        </p>
        {data.apps.length === 0 ? <EmptyNote className="mt-4">No apps connected yet.</EmptyNote> : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-160 text-sm">
              <thead className="text-xs text-secondary">
                <tr>{HEADS.map((h) => <th key={h} scope="col" className="pr-3 pb-2 text-left font-medium whitespace-nowrap">{h}</th>)}<th><span className="sr-only">End</span></th></tr>
              </thead>
              <tbody className="divide-y divide-base-300">
                {data.apps.map((a) => <AppRow key={a.id} app={a} workspaceId={workspaceId} workspaceName={workspaceName} />)}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-4 text-sm text-secondary">Scripts with no sign-in use an API key instead: <Link href={apiKeysHref} className="font-medium text-base-content underline underline-offset-2">Settings › API keys</Link>.</p>
      </section>
    </div>
  );
}

function ConnectBox({ address }: { address: string }) {
  const { toast } = useActionFeedback();
  const copy = async () => {
    await navigator.clipboard.writeText(address);
    toast.add({ title: "Address copied.", type: "success" });
  };
  return (
    <section aria-labelledby="connect-h" className="rounded-box border border-base-300 p-6">
      <h3 id="connect-h" className="text-base font-semibold">Connect an AI app</h3>
      <p className="mt-1 text-sm leading-relaxed text-secondary">
        Add RocketEase to Claude, ChatGPT, VS Code or any app that speaks MCP. Paste this address. The app sends you here to sign in and choose what it may do.
      </p>
      <div className="mt-3.5 flex items-center gap-2.5">
        <code className="min-w-0 flex-1 truncate rounded-field bg-base-200 px-3 py-2.5 font-mono text-sm">{address}</code>
        <Button variant="outline" color="neutral" onClick={copy}>Copy</Button>
      </div>
    </section>
  );
}
