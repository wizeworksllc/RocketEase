"use client";

import { useEffect, useState } from "react";
import type { pendingAuthorization } from "@/lib/tracking/pending";
import { Badge, Button } from "@wizeworks/silicaui-react";
import { disconnectTrackingSource, rotateWebhookSecret, syncTrackingSourceNow } from "@/lib/actions/settings/tracking-sources";
import { useActionFeedback } from "@/lib/use-action-feedback";
import { ConnectSource, SecretPanel, type NewSecret } from "./tracking-connect";
import { EmptyNote } from "@/components/shared/empty-note";

export type TrackingSourceRow = {
  id: string;
  kind: "ga4" | "shopify" | "webhook";
  kindLabel: string;
  name: string;
  status: "connecting" | "healthy" | "action_required" | "disconnected";
  window: string;
  lastSyncLabel: string | null;
  authorization: ReturnType<typeof pendingAuthorization>;
  message: string | null;
  endpoint: string | null;
};

export type TrackingSourcesProps = { workspaceId: string; sources: TrackingSourceRow[]; canEdit: boolean; enabled: { ga4: boolean; shopify: boolean } };

const STATUS: Record<TrackingSourceRow["status"], { label: string; color: "success" | "warning" | "error" | "neutral" | "info"; glyph: string }> = {
  connecting: { label: "Connecting", color: "info", glyph: "◌" },
  healthy: { label: "Healthy", color: "success", glyph: "✓" },
  action_required: { label: "Action required", color: "error", glyph: "!" },
  disconnected: { label: "Disconnected", color: "neutral", glyph: "–" },
};

/** Conversion sources: what reports conversions back to us, and how fresh each one is. */
export function TrackingSources({ workspaceId, sources, canEdit, enabled }: TrackingSourcesProps) {
  const { run, pending } = useActionFeedback();
  const [secret, setSecret] = useState<NewSecret | null>(null);
  const live = sources.filter((s) => s.status !== "disconnected");

  return (
    <section aria-labelledby="sources-h">
      <h3 id="sources-h" className="text-base font-semibold">Conversion sources</h3>
      <p className="mt-1 text-sm leading-relaxed text-secondary">
        What happens after the click. Each source reports conversions under its own attribution model and window, in its own currency; we import what it reports and never re-model or convert it. Conversions and revenue stay unavailable until a healthy source exists.
      </p>

      {live.length > 0 && (
        <ul className="mt-3 divide-y divide-base-300 rounded-box border border-base-300">
          {live.map((s) => (
            <SourceLine
              key={s.id}
              s={s}
              canEdit={canEdit}
              enabled={s.kind === "webhook" || enabled[s.kind]}
              pending={pending}
              onSync={() => run(() => syncTrackingSourceNow({ workspaceId, sourceId: s.id }))}
              onDisconnect={() => run(() => disconnectTrackingSource({ workspaceId, sourceId: s.id }))}
              onRotate={() => run(() => rotateWebhookSecret({ workspaceId, sourceId: s.id }), (r) => { if (r.secret && r.endpoint) setSecret({ secret: r.secret, endpoint: r.endpoint }); })}
            />
          ))}
        </ul>
      )}
      {live.length === 0 && <EmptyNote className="mt-3">No conversion source connected. Conversions, revenue, and ROAS are shown as unavailable with the reason, never as zero.</EmptyNote>}

      {secret && <SecretPanel secret={secret} onDismiss={() => setSecret(null)} />}
      {canEdit ? <ConnectSource workspaceId={workspaceId} enabled={enabled} onSecret={setSecret} /> : <p className="mt-3 text-xs text-secondary">Only owners and admins can connect conversion sources.</p>}
    </section>
  );
}

type LineProps = { s: TrackingSourceRow; canEdit: boolean; enabled: boolean; pending: boolean; onSync: () => void; onDisconnect: () => void; onRotate: () => void };

function SourceLine({ s, canEdit, enabled, pending, onSync, onDisconnect, onRotate }: LineProps) {
  const auth = s.authorization;
  const [elapsed, setElapsed] = useState<number | null>(null);
  useEffect(() => {
    if (!auth || auth.expired) return;
    const timer = window.setTimeout(() => setElapsed(auth.expiresAt), Math.max(0, auth.expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [auth]);
  const expired = auth && (auth.expired || elapsed === auth.expiresAt);
  const st = expired ? { label: "Authorization expired", color: "warning" as const, glyph: "!" } : STATUS[s.status];
  const provider = s.kind === "ga4" ? "Google" : "Shopify";
  function retry() {
    // Let the user verify the property or shop before starting another attempt.
    const field = document.getElementById(`${s.kind}-field`);
    if (!(field instanceof HTMLInputElement) || !auth) return;
    if (!field.value) field.value = auth.value;
    field.focus();
    field.select();
    field.scrollIntoView({ block: "center" });
  }
  return (
    <li className="flex flex-wrap items-start gap-4 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{s.name}</span>
          <span className="text-sm text-secondary">{s.kindLabel}</span>
          <Badge size="sm" variant="soft" color={st.color}>
            <span aria-hidden="true">{st.glyph}</span> {st.label}
          </Badge>
        </div>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-secondary">
          <span>Window: {s.window}</span>
          <span className="text-secondary">· {s.lastSyncLabel ? `Last import ${s.lastSyncLabel}` : "Not imported yet"}</span>
        </div>
        {auth ? (
          <p className="mt-1 text-sm text-secondary" role="status">
            {expired
              ? `${provider} authorization did not finish within 10 minutes. ${canEdit && enabled ? "Review the details below and select Connect to try again." : "Ask a workspace admin to reconnect."}`
              : `Waiting for ${provider} authorization. Finish approval in ${provider} within 10 minutes, then refresh this page.`}
          </p>
        ) : s.message && <p className="mt-1 text-sm text-secondary">{s.message}</p>}
        {s.endpoint && <p className="mt-1 break-all font-mono text-xs text-secondary">{s.endpoint}</p>}
      </div>
      {canEdit && (
        <div className="flex items-center gap-1">
          {auth ? (
            expired && enabled && <Button size="sm" variant="outline" color="primary" disabled={pending} onClick={retry}>Review and retry</Button>
          ) : <Button size="sm" variant="ghost" color="neutral" disabled={pending} onClick={onSync}>Check now</Button>}
          {s.kind === "webhook" && <Button size="sm" variant="ghost" color="neutral" disabled={pending} onClick={onRotate}>Rotate secret</Button>}
          <Button size="sm" variant="ghost" color="error" disabled={pending} onClick={onDisconnect}>{expired ? "Dismiss" : "Disconnect"}</Button>
        </div>
      )}
    </li>
  );
}
