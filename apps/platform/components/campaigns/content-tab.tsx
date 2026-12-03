"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@wizeworks/silicaui-react";
import { attachContent, detachContent } from "@/lib/actions/campaigns";
import { METRICS, formatMetric } from "@/lib/analytics/metrics";
import type { CampaignDetailData } from "@/lib/campaigns/detail";
import type { ContentRow } from "@/lib/campaigns/tabs";
import { workspacePath } from "@/lib/nav";
import { useActionFeedback } from "@/lib/use-action-feedback";
import { groupOf } from "@/lib/posts/groups";
import { PostStatusChip } from "../posts/status-chip";
import { NetMark } from "../net-mark";
import { MissingValue } from "@/components/shared/hint";
import { Empty, Panel } from "./period-bar";

function AttachForm({ data }: { data: CampaignDetailData }) {
  const { run, pending } = useActionFeedback();
  const [itemId, setItemId] = useState("");
  const items = data.content!.attachable;
  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (itemId) run(() => attachContent(data.workspaceId, data.campaign.id, itemId), () => setItemId("")); }}>
      <select className="select select-sm w-auto max-w-80" value={itemId} onChange={(e) => setItemId(e.target.value)} aria-label="Content item to attach">
        <option value="">Attach existing content…</option>
        {items.map((i) => (<option key={i.id} value={i.id}>{i.title} · {i.status.replace("_", " ")}</option>))}
      </select>
      <Button type="submit" size="sm" variant="outline" color="neutral" disabled={!itemId} loading={pending}>Attach</Button>
      <Link href={`${workspacePath(data.workspaceId, "create")}?campaign=${data.campaign.id}`} className="btn btn-primary btn-sm">Create new post</Link>
    </form>
  );
}

const missing = (r: ContentRow, label: string) => <MissingValue reason={r.status === "published" ? `The network has not reported ${label.toLowerCase()} yet.` : "Not published yet."} label={label} />;
const reachOf = (r: ContentRow) => (r.reach === null ? missing(r, "Reach") : formatMetric(METRICS.reach, r.reach));
const engOf = (r: ContentRow) => (r.engagement === null ? missing(r, "Engagement") : formatMetric(METRICS.engagement, r.engagement));
const titleOf = (data: CampaignDetailData, r: ContentRow) => (
  <><Link href={workspacePath(data.workspaceId, `posts/${r.id}`)} className="font-medium hover:underline">{r.title}</Link>{r.addedBy && <div className="text-xs text-secondary">Added by {r.addedBy}</div>}</>
);

function RemoveButton({ data, r }: { data: CampaignDetailData; r: ContentRow }) {
  const { run, pending } = useActionFeedback();
  if (!data.canDraft) return null;
  return <Button size="sm" variant="ghost" color="neutral" loading={pending} onClick={() => run(() => detachContent(data.workspaceId, data.campaign.id, r.id))}>Remove</Button>;
}

function Row({ data, r }: { data: CampaignDetailData; r: ContentRow }) {
  return (
    <tr>
      <td className="py-2">{titleOf(data, r)}</td>
      <td className="py-2"><PostStatusChip status={r.status} group={groupOf(r.status)} size="sm" /></td>
      <td className="py-2"><span className="flex items-center gap-1">{r.networks.map((n) => (<NetMark key={n} network={n} size={14} />))}{r.networks.length === 0 && <span className="text-xs text-secondary">No channels</span>}</span></td>
      <td className="py-2 text-xs text-secondary">{r.when ?? "Not scheduled"}</td>
      <td className="py-2 text-right text-sm">{reachOf(r)}</td>
      <td className="py-2 text-right text-sm font-semibold">{engOf(r)}</td>
      <td className="py-2 text-right"><RemoveButton data={data} r={r} /></td>
    </tr>
  );
}

/** Phones get one card per post; a seven-column table does not fit 390px. */
function Card({ data, r }: { data: CampaignDetailData; r: ContentRow }) {
  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex items-start justify-between gap-3"><div className="min-w-0">{titleOf(data, r)}</div><PostStatusChip status={r.status} group={groupOf(r.status)} size="sm" /></div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-secondary">
        <span className="flex items-center gap-1">{r.networks.map((n) => (<NetMark key={n} network={n} size={14} />))}</span>
        <span>{r.when ?? "Not scheduled"}</span>
        <span>Reach {reachOf(r)}</span><span>Engagement {engOf(r)}</span>
      </div>
      <div><RemoveButton data={data} r={r} /></div>
    </li>
  );
}

/** Organic content attached to the campaign (flows.md step 2). Reach/engagement are lifetime post facts. */
export function ContentTab({ data }: { data: CampaignDetailData }) {
  const rows = data.content!.rows;
  return (
    <Panel title={`Content (${rows.length})`} action={data.canDraft && !data.campaign.archived ? <AttachForm data={data} /> : undefined}>
      {rows.length === 0 ? <Empty>No content attached yet. Attach an existing post or create one for this campaign.</Empty> : (
        <>
          <ul className="divide-y divide-base-300 md:hidden">{rows.map((r) => (<Card key={r.id} data={data} r={r} />))}</ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-180 text-sm">
              <thead className="text-xs text-secondary"><tr><th className="pb-2 text-left font-medium">Post</th><th className="pb-2 text-left font-medium">Status</th><th className="pb-2 text-left font-medium">Channels</th><th className="pb-2 text-left font-medium">Published / scheduled</th><th className="pb-2 text-right font-medium">Reach</th><th className="pb-2 text-right font-medium">Engagement</th><th /></tr></thead>
              <tbody className="divide-y divide-base-300">{rows.map((r) => (<Row key={r.id} data={data} r={r} />))}</tbody>
            </table>
          </div>
        </>
      )}
    </Panel>
  );
}
