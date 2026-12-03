import Link from "next/link";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { NetMark } from "@/components/library-screen";
import { OverviewEmpty as Empty } from "@/components/overview-card";
import { db } from "@/db";
import { campaign } from "@/db/schema/campaigns";
import { METRICS, formatMetric } from "@/lib/analytics/metrics";
import { parseAnalyticsFilters } from "@/lib/analytics/periods";
import { topPosts } from "@/lib/analytics/queries";
import { workspacePath } from "@/lib/nav";
import { formatInZone } from "@/lib/time";

type Recent = { id: string; title: string }[];

/** Ranked by engagement over the same 28 days Analytics opens on; recent posts stand in until numbers arrive. */
export async function TopPostsBody({ workspaceId, tz, recent }: { workspaceId: string; tz: string; recent: Recent }) {
  const f = parseAnalyticsFilters({}, tz);
  const top = await topPosts(workspaceId, f, f, "engagement", 4);
  if (top.length) {
    return (
      <>
        <ul className="flex flex-col gap-0.5">{top.map((p) => (<li key={p.itemId}><Link href={workspacePath(workspaceId, `posts/${p.itemId}`)} className="flex items-center gap-2 py-1.5 text-sm hover:underline"><NetMark network={p.network} size={14} /><span className="min-w-0 flex-1 truncate">{p.title}</span><span className="font-semibold">{formatMetric(METRICS.engagement, p.engagement)}</span></Link></li>))}</ul>
        <p className="mt-3 text-xs text-secondary">Engagement, last 28 days.</p>
      </>
    );
  }
  if (!recent.length) return <Empty title="No posts yet" body="Your best posts show here once you start publishing." cta="Create your first post" href={workspacePath(workspaceId, "create")} />;
  return (
    <>
      <ul className="flex flex-col gap-0.5">{recent.map((r) => (<li key={r.id}><Link href={workspacePath(workspaceId, `posts/${r.id}`)} className="block truncate py-1.5 text-sm hover:underline">{r.title}</Link></li>))}</ul>
      <p className="mt-3 text-xs text-secondary">Published. Their numbers show here after the first sync.</p>
    </>
  );
}

const STATUS_LABEL = { draft: "Draft", active: "Active", paused: "Paused", completed: "Completed" } as const;

export async function CampaignsBody({ workspaceId, tz }: { workspaceId: string; tz: string }) {
  const rows = await db.select({ id: campaign.id, name: campaign.name, status: campaign.status, startAt: campaign.startAt, endAt: campaign.endAt }).from(campaign)
    .where(and(eq(campaign.workspaceId, workspaceId), isNull(campaign.archivedAt), inArray(campaign.status, ["active", "draft", "paused"]))).orderBy(asc(campaign.startAt)).limit(4);
  if (!rows.length) return <Empty title="No campaigns yet" body="Group posts and ads around one goal, then see how they did together." cta="Create a campaign" href={workspacePath(workspaceId, "campaigns")} />;
  const day = (d: Date | null) => (d ? formatInZone(d, tz, { month: "short", day: "numeric" }) : "no date");
  return (
    <ul className="flex flex-col gap-0.5">
      {rows.map((c) => (<li key={c.id}><Link href={workspacePath(workspaceId, `campaigns/${c.id}`)} className="flex items-center gap-2 py-1.5 text-sm hover:underline"><span className="min-w-0 flex-1 truncate font-medium">{c.name}</span><span className="text-xs text-secondary">{STATUS_LABEL[c.status]} · {day(c.startAt)} – {day(c.endAt)}</span></Link></li>))}
    </ul>
  );
}

const CHANNEL: Record<string, [string, string]> = { healthy: ["Healthy", "bg-success"], action_required: ["Reconnect", "bg-error"], revoked: ["Access removed", "bg-error"] };

/** Same dot + label as Connected accounts, so one state reads one way everywhere. */
export function ChannelState({ status }: { status: string }) {
  const [label, dot] = CHANNEL[status] ?? [status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, " "), "bg-warning"];
  return <span className="flex shrink-0 items-center gap-1.5 text-xs text-secondary"><span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden="true" />{label}</span>;
}
