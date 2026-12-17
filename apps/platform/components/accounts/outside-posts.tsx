"use client";

import { Button, Switch } from "@wizeworks/silicaui-react";
import { OUTSIDE_POSTS, type OutsideSupport } from "@rocketease/providers/client";
import { NETWORK_LABEL } from "@/components/composer/types";
import { checkOutsideNow, setOutsidePosts } from "@/lib/actions/outside-posts";
import type { OutsideRow } from "@/lib/accounts/types";
import { HORIZON_LABEL, HORIZONS, isHorizon } from "@/lib/outside/settings";
import { useActionFeedback } from "@/lib/use-action-feedback";

const STATE_LABEL: Record<OutsideSupport["state"], string> = { yes: "Yes", next: "Coming next", not_now: "Not now", no: "No" };

type Props = { workspaceId: string; network: string; row: OutsideRow; canManage: boolean };

/** Mockup: Connected accounts › TikTok › Posts made outside RocketEase. */
export function OutsidePostsPanel({ workspaceId, network, row, canManage }: Props) {
  const { run, pending } = useActionFeedback();
  const app = NETWORK_LABEL[network] ?? network;
  const save = (enabled: boolean, horizon = row.horizon) => run(() => setOutsidePosts({ workspaceId, channelId: row.channelId, enabled, horizon }));
  return (
    <section className="mt-3 border-t border-base-300 pt-3" aria-labelledby={`outside-${row.channelId}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 max-w-130">
          <h3 id={`outside-${row.channelId}`} className="text-sm font-semibold">Posts made outside RocketEase</h3>
          <p className="mt-1 text-sm text-secondary">Bring in posts made in the {app} app, with their totals. They show in Posts, the Grid and Analytics. RocketEase never edits or deletes them.</p>
        </div>
        <label className="flex items-center gap-2 text-sm font-medium">{row.enabled ? "On" : "Off"}<Switch checked={row.enabled} disabled={!canManage || pending} onCheckedChange={(v: boolean) => save(v)} aria-label="Posts made outside RocketEase" /></label>
      </div>
      {row.enabled && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <label className="flex items-center gap-2">
            <span className="text-secondary">How far back on the first check</span>
            <select className="select select-sm w-auto" value={row.horizon} disabled={!canManage || pending} onChange={(e) => isHorizon(e.target.value) && save(true, e.target.value)}>
              {HORIZONS.map((h) => <option key={h} value={h}>{HORIZON_LABEL[h]}</option>)}
            </select>
          </label>
          <span className="text-secondary">{row.lastCheck ? `Last check ${row.lastCheck}` : "Not checked yet"} · {row.found} {row.found === 1 ? "post" : "posts"} found</span>
          {canManage && <Button size="sm" variant="outline" color="neutral" disabled={pending} onClick={() => run(() => checkOutsideNow(workspaceId, row.channelId))}>Check now</Button>}
        </div>
      )}
      {row.error && <p className="mt-2 text-sm text-error">The last check failed: {row.error}</p>}
      <NetworkTable />
    </section>
  );
}

function NetworkTable() {
  const rows = Object.entries(OUTSIDE_POSTS).filter(([net]) => net !== "mock");
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer font-medium">Which networks can do this</summary>
      <table className="mt-2 w-full text-left">
        <thead className="text-secondary"><tr><th className="py-1 pr-4 font-medium">Network</th><th className="py-1 pr-4 font-medium">Brings posts in</th><th className="py-1 font-medium">Why</th></tr></thead>
        <tbody className="divide-y divide-base-300">
          {rows.map(([net, s]) => (
            <tr key={net}><td className="py-1.5 pr-4">{NETWORK_LABEL[net] ?? net}</td><td className="py-1.5 pr-4 font-medium">{STATE_LABEL[s.state]}</td><td className="py-1.5 text-secondary">{s.reason ?? "Ready now."}</td></tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
