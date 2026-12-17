"use client";

import { useState } from "react";
import { Button } from "@wizeworks/silicaui-react";
import { attachContent } from "@/lib/actions/campaigns/content";
import { duplicateItem } from "@/lib/actions/content";
import { workspacePath } from "@/lib/nav";
import { useActionFeedback } from "@/lib/use-action-feedback";

type Props = { workspaceId: string; itemId: string; canCreate: boolean; campaigns: { id: string; name: string }[] | null; currentCampaignId: string | null };

/** A found post cannot be edited; it can join a campaign, or start a new post. */
export function FoundActions({ workspaceId, itemId, canCreate, campaigns, currentCampaignId }: Props) {
  const { run, pending, router } = useActionFeedback();
  const [campaignId, setCampaignId] = useState(currentCampaignId ?? "");
  const reuse = () => run(async () => {
    const r = await duplicateItem(workspaceId, itemId);
    if ("itemId" in r) { router.push(workspacePath(workspaceId, `create?item=${r.itemId}`)); return { ok: "A new draft has this post's words." }; }
    return r;
  });
  return (
    <>
      {campaigns && campaigns.length > 0 && (
        <form className="flex items-center gap-1" onSubmit={(e) => { e.preventDefault(); if (campaignId) run(() => attachContent(workspaceId, campaignId, itemId)); }}>
          <label htmlFor="found-campaign" className="sr-only">Campaign</label>
          <select id="found-campaign" className="select select-sm w-auto" value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
            <option value="">Choose a campaign</option>
            {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <Button type="submit" size="sm" variant="outline" color="neutral" disabled={pending || !campaignId || campaignId === currentCampaignId}>Add to campaign</Button>
        </form>
      )}
      {canCreate && <Button size="sm" variant="outline" color="neutral" disabled={pending} onClick={reuse}>Use in a new post</Button>}
    </>
  );
}
