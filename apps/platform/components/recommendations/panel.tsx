import Link from "next/link";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import type { RecommendationRow } from "@/lib/recommendations/store";
import { workspacePath } from "@/lib/nav";
import { RecommendationCard } from "./card";

/**
 * Home pulse: the top few recommendations with their evidence. When nothing has
 * been computed we say why, rather than showing an empty chart.
 */
export function RecommendationsPulse({ workspaceId, recs, hasChannels, hasPublished }: { workspaceId: string; recs: RecommendationRow[]; hasChannels: boolean; hasPublished: boolean }) {
  if (!recs.length) {
    return (
      <div className="flex flex-col items-center py-4 text-center">
        <h3 className="text-sm font-semibold">Not enough data yet</h3>
        <p className="mt-1 max-w-65 text-sm leading-normal text-secondary">
          {!hasChannels
            ? "Connect a channel so we can read its numbers. Advice comes from your own posts, never from other businesses."
            : !hasPublished
              ? "Publish a few posts. Once their numbers arrive, we look at the last 90 days every night and explain what we find."
              : "Tips show up here once you have published enough posts to compare. We never guess from too few."}
        </p>
        <Link href={workspacePath(workspaceId, hasChannels ? "create" : "accounts")} className={`${buttonClasses({ color: "primary", size: "sm" })} mt-3`}>{hasChannels ? "Create a post" : "Connect accounts"}</Link>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      {recs.map((r) => (<RecommendationCard key={r.id} workspaceId={workspaceId} rec={r} compact />))}
      <Link href={workspacePath(workspaceId, "analytics/recommendations")} className="inline-block py-1 text-xs font-medium hover:underline">See all recommendations →</Link>
    </div>
  );
}
