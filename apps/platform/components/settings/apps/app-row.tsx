"use client";

import { Button } from "@wizeworks/silicaui-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { endAiApp } from "@/lib/actions/settings/ai-apps";
import type { ConnectedApp } from "@/lib/oauth/connected";
import { useActionFeedback } from "@/lib/use-action-feedback";

export function AppRow({ app, workspaceId, workspaceName }: { app: ConnectedApp; workspaceId: string; workspaceName: string }) {
  const { run, pending } = useActionFeedback();
  const cell = "py-3 pr-3 align-top";
  return (
    <tr>
      <td className={cell}><span className="font-semibold">{app.name}</span>{app.host && <span className="block text-xs text-secondary">{app.host}</span>}</td>
      <td className={cell}>{app.workspaces}</td>
      <td className={cell}>{app.canDo}</td>
      <td className={cell}>{app.allowedBy}<span className="block text-xs text-secondary">{app.allowedAt}</span></td>
      <td className={cell}>{app.lastUsedAt ?? "Never"}</td>
      <td className="py-3 text-right align-top">
        <ConfirmDialog
          trigger={<Button size="sm" variant="outline" color="error" disabled={pending} aria-label={`End ${app.name}`}>End</Button>}
          title={app.mine ? `End ${app.name}?` : `Take ${app.name} out of ${workspaceName}?`}
          description={app.mine ? "It stops at once, in every workspace. Drafts it made stay. To use it again, connect it again." : `${app.allowedBy} allowed this app. It stops working in ${workspaceName} at once. Drafts it made stay.`}
          confirmLabel="End"
          onConfirm={() => run(() => endAiApp({ workspaceId, grantId: app.id }))}
        />
      </td>
    </tr>
  );
}
