import Link from "next/link";
import type { CanonicalMetric } from "@rocketease/providers/client";
import { MissingValue } from "@/components/shared/hint";
import { workspacePath } from "@/lib/nav";
import type { FoundTotals } from "@/lib/outside/totals";
import { formatInZone } from "@/lib/time";

const CARD = "rounded-box border border-base-300 p-5";
const TILES: [CanonicalMetric, string][] = [["video_views", "Views"], ["reactions", "Likes"], ["comments", "Comments"], ["shares", "Shares"]];
const stamp = (d: Date, tz: string) => formatInZone(d, tz, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** Mockup OutsidePost › Performance: the network's own totals; a missing number is never a 0. */
export function FoundPerformance({ totals, app, network, tz }: { totals: FoundTotals; app: string; network: string; tz: string }) {
  const none = Object.keys(totals.values).length === 0;
  return (
    <section className={CARD} aria-labelledby="perf-h">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="perf-h" className="text-base font-semibold">Performance</h2>
        <span className="text-sm text-secondary">{totals.freshAt ? `Totals from ${app} · updated ${stamp(totals.freshAt, tz)}` : "No totals yet. They arrive with the next check."}</span>
      </div>
      {!none && (
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {TILES.map(([metric, label]) => (
            <div key={metric} className="rounded-field border border-base-300 p-3">
              <dt className="text-sm text-secondary">{label}</dt>
              <dd className="mt-1 text-xl font-semibold">{totals.values[metric] !== undefined ? totals.values[metric]!.toLocaleString("en-US") : <MissingValue label={label} reason={`Not shared by ${app}.`} />}</dd>
            </div>
          ))}
        </dl>
      )}
      {network === "tiktok" && <p className="mt-3 text-sm text-secondary">TikTok does not share reach or watch time for a single video. Daily numbers come with Turn on comments in Connected accounts.</p>}
    </section>
  );
}

/** Mockup OutsidePost › aside: where the post came from, its comments, and its activity. */
export function FoundAside({ workspaceId, app, foundAt, tz }: { workspaceId: string; app: string; foundAt: Date; tz: string }) {
  return (
    <>
      <section className={CARD} aria-labelledby="origin-h">
        <h2 id="origin-h" className="text-base font-semibold">Where it came from</h2>
        <p className="mt-2 text-sm leading-relaxed text-secondary">This post was made in the {app} app. RocketEase found it on a check and shows it here so it counts with everything else. RocketEase cannot edit, move or delete it. Do that in the {app} app.</p>
      </section>
      <section className={CARD} aria-labelledby="comments-h">
        <h2 id="comments-h" className="text-base font-semibold">Comments</h2>
        <p className="mt-2 text-sm text-secondary">Comments on this post arrive in the Inbox, with every other comment.</p>
        <Link href={workspacePath(workspaceId, "inbox")} className="mt-2 inline-block py-1 text-sm font-semibold hover:underline">Open the Inbox →</Link>
      </section>
      <section className={CARD} aria-labelledby="activity-h">
        <h2 id="activity-h" className="text-base font-semibold">Activity</h2>
        <p className="mt-2 flex items-start justify-between gap-3 text-sm"><span className="font-medium">Found by RocketEase</span><span className="shrink-0 text-xs text-secondary">{stamp(foundAt, tz)}</span></p>
      </section>
    </>
  );
}
