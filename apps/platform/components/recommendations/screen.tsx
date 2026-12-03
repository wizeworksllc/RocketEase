"use client";

import Link from "next/link";
import { Button } from "@wizeworks/silicaui-react";
import type { RecommendationRow } from "@/lib/recommendations/store";
import { recomputeRecommendations } from "@/lib/actions/recommendations";
import { useActionFeedback } from "@/lib/use-action-feedback";
import { workspacePath } from "@/lib/nav";
import { RecommendationCard } from "./card";

export type RecommendationsScreenData = {
  workspaceId: string;
  open: RecommendationRow[];
  decided: RecommendationRow[];
  computedLabel: string | null;
  definitionsVersion: string;
  canRecompute: boolean;
  hasChannels: boolean;
};

/** Full recommendations list (analytics.md "Improve"): every card carries its evidence. */
export function RecommendationsScreen({ data }: { data: RecommendationsScreenData }) {
  const { run, pending } = useActionFeedback();
  const { workspaceId } = data;
  return (
    <div className="mx-auto flex w-full max-w-360 flex-col gap-4 px-4 py-5 lg:px-8">
      <nav className="text-sm text-secondary" aria-label="Breadcrumb">
        <Link href={workspacePath(workspaceId, "analytics")} className="inline-block py-1 hover:underline">Analytics</Link> <span className="mx-1">›</span> <span className="text-base-content">Recommendations</span>
      </nav>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="app-title">Recommendations</h1>
          <p className="mt-1 text-base text-secondary">Advice from your own posts over the last 90 days. Each card shows the numbers it is based on.</p>
        </div>
        {data.canRecompute && <Button variant="outline" color="neutral" loading={pending} onClick={() => run(() => recomputeRecommendations(workspaceId))}>Recompute</Button>}
      </div>
      <p className="text-sm text-secondary" title={`Metric definitions ${data.definitionsVersion}`}>{data.computedLabel ? `Last checked ${data.computedLabel}. ` : "Not checked yet. "}We check again every night. Advice you do not answer goes away after 14 days.</p>

      {data.open.length === 0 ? (
        <div className="rounded-box border border-dashed border-base-300 p-6 text-center text-sm text-secondary">
          {data.hasChannels
            ? <>No advice yet. We only give advice when there is enough to go on: at least 8 published posts on a channel, 3 posts of each kind (photo, video, text), or a full week of numbers to compare. <Link href={workspacePath(workspaceId, "create")} className="font-medium text-base-content underline">Create a post</Link></>
            : <>No channels connected yet. <Link href={workspacePath(workspaceId, "accounts")} className="font-medium hover:underline">Connect a channel</Link> so we can read its numbers.</>}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {data.open.map((r) => (<RecommendationCard key={r.id} workspaceId={workspaceId} rec={r} />))}
        </div>
      )}

      {data.decided.length > 0 && (
        <section aria-labelledby="decided-h" className="mt-2">
          <h2 id="decided-h" className="text-sm font-semibold">Dismissed and applied</h2>
          <p className="mt-1 text-xs text-secondary">Kept until they expire, so a recompute doesn&rsquo;t bring back advice you already answered.</p>
          <div className="mt-3 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {data.decided.map((r) => (<RecommendationCard key={r.id} workspaceId={workspaceId} rec={r} compact />))}
          </div>
        </section>
      )}
    </div>
  );
}
