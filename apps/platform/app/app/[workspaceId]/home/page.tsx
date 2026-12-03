import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, gte, inArray, isNull, ne } from "drizzle-orm";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import { NetMark } from "@/components/library-screen";
import { OverviewCard as Card, OverviewEmpty as Empty } from "@/components/overview-card";
import { MakeLink } from "@/components/make/entry";
import { db } from "@/db";
import { contentItem, postVariant } from "@/db/schema/content";
import { channel } from "@/db/schema/connections";
import { hasCapability, requireWorkspace } from "@/lib/session";
import { formatInZone, tzLabel } from "@/lib/time";
import { workspacePath } from "@/lib/nav";
import { conversationSummary } from "@/lib/engagement/summary";
import { overdueRequestsFor } from "@/lib/approvals/due";
import { listRecommendations } from "@/lib/recommendations/store";
import { RecommendationsPulse } from "@/components/recommendations/panel";
import { Checklist, loadChecklist } from "./checklist";
import { WaitingOnYou } from "./waiting";
import { CampaignsBody, ChannelState, TopPostsBody } from "./cards";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const { workspace, session } = await requireWorkspace(workspaceId);
  const tz = workspace.timezone;

  const [channels, checklist, failed, upcoming, recentPublished, [{ n: scheduledCount }], convs, recs, overdue] = await Promise.all([
    db.select().from(channel).where(and(eq(channel.workspaceId, workspaceId), ne(channel.status, "disconnected"))),
    loadChecklist(workspaceId),
    db.select({ item: contentItem }).from(contentItem).where(and(eq(contentItem.workspaceId, workspaceId), isNull(contentItem.deletedAt), inArray(contentItem.status, ["failed", "partially_published"]))).orderBy(desc(contentItem.updatedAt)).limit(5),
    db.select({ v: postVariant, item: contentItem, ch: channel }).from(postVariant).innerJoin(contentItem, eq(contentItem.id, postVariant.contentItemId)).innerJoin(channel, eq(channel.id, postVariant.channelId)).where(and(eq(postVariant.workspaceId, workspaceId), eq(postVariant.status, "scheduled"), gte(postVariant.scheduledAt, new Date()))).orderBy(postVariant.scheduledAt).limit(6),
    db.select({ item: contentItem }).from(contentItem).where(and(eq(contentItem.workspaceId, workspaceId), isNull(contentItem.deletedAt), eq(contentItem.status, "published"))).orderBy(desc(contentItem.updatedAt)).limit(5),
    db.select({ n: count() }).from(contentItem).where(and(eq(contentItem.workspaceId, workspaceId), isNull(contentItem.deletedAt), eq(contentItem.status, "scheduled"))),
    conversationSummary(workspaceId, session.user.id, tz),
    listRecommendations(workspaceId, { statuses: ["open"], limit: 3 }),
    overdueRequestsFor(workspaceId, { userId: session.user.id, role: workspace.role, grants: workspace.grants }),
  ]);
  const disconnected = channels.filter((c) => c.status === "action_required" || c.status === "revoked");
  const hasPosts = Number(scheduledCount) > 0 || recentPublished.length > 0;
  const firstName = session.user.name.split(" ")[0];
  const canCreate = hasCapability(workspace, "content.create");
  // The setup list is the workspace's, so only someone who can change the workspace sees it.
  const allDone = checklist.allDone || !hasCapability(workspace, "workspace.settings");
  const attention = failed.length + disconnected.length + overdue.length;

  return (
    <div className="mx-auto w-full max-w-360 px-6 py-5 lg:px-8">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="app-title">{allDone ? `Good to see you, ${firstName}.` : `Welcome to RocketEase, ${firstName}`}</h1>
          <p className="mt-1 text-base text-secondary">{allDone ? `${workspace.name} · ${tzLabel(tz)}` : "Let's get you set up to plan, publish, and grow your brand."}</p>
        </div>
        {canCreate && (
          <div className="flex flex-wrap items-center gap-2">
            <MakeLink workspaceId={workspaceId} organizationId={workspace.organizationId} />
            <Link href={workspacePath(workspaceId, "create")} className={buttonClasses({ color: "primary" })}>{hasPosts ? "Create post" : "Create your first post"}</Link>
          </div>
        )}
      </div>

      {attention > 0 && (
        <section className="mt-5 rounded-box border border-error/40 bg-error/10 p-5" aria-labelledby="attention-h">
          <h2 id="attention-h" className="text-base font-semibold text-error">Needs attention ({attention})</h2>
          <ul className="mt-2 flex flex-col gap-1.5 text-sm">
            {disconnected.map((c) => (<li key={c.id}><Link href={workspacePath(workspaceId, "accounts")} className="hover:underline"><NetMark network={c.network} size={14} /> <strong>{c.name}</strong> needs to be reconnected{c.health.message ? ` — ${c.health.message}` : ""}.</Link></li>))}
            {failed.map(({ item }) => (<li key={item.id}><Link href={workspacePath(workspaceId, `posts/${item.id}`)} className="hover:underline"><strong>{item.title}</strong> {item.status === "partially_published" ? "published to some destinations only" : "failed to publish"}. Open to retry.</Link></li>))}
            {overdue.slice(0, 5).map((r) => (<li key={r.id}><Link href={workspacePath(workspaceId, `approvals?request=${r.id}`)} className="hover:underline"><strong>{r.title}</strong> is overdue for review — due {formatInZone(r.dueAt, tz, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}. Open to review.</Link></li>))}
            {overdue.length > 5 && <li><Link href={workspacePath(workspaceId, "approvals?tab=overdue")} className="hover:underline">{overdue.length - 5} more overdue in Approvals.</Link></li>}
          </ul>
        </section>
      )}

      <WaitingOnYou workspaceId={workspaceId} me={{ userId: session.user.id, role: workspace.role, grants: workspace.grants }} tz={tz} />

      {!allDone && <Checklist steps={checklist.steps} />}

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card title="Connected accounts" href={workspacePath(workspaceId, "accounts")} linkLabel="Manage accounts">
          {channels.length === 0 ? (
            <Empty title="You haven't connected any accounts yet" body="Connect your social accounts to start publishing and managing your content in one place." cta="Connect accounts" href={workspacePath(workspaceId, "accounts")} />
          ) : (
            <ul className="flex flex-col gap-0.5">{channels.map((c) => (<li key={c.id} className="flex items-center gap-2 text-sm"><NetMark network={c.network} size={16} /><span className="min-w-0 flex-1 truncate font-medium">{c.name}</span><ChannelState status={c.status} /></li>))}</ul>
          )}
          {channels.length > 0 && hasCapability(workspace, "channels.manage") && (
            <Link href={workspacePath(workspaceId, "accounts")} className="mt-auto inline-block self-start pt-3 text-sm font-medium hover:underline">+ Connect another account</Link>
          )}
        </Card>
        <Card title="Content calendar" href={workspacePath(workspaceId, "calendar")} linkLabel="View calendar">
          {upcoming.length === 0 ? (
            <Empty title="Your calendar is empty" body="Plan and schedule your content across all your connected platforms." cta={hasPosts ? "Create post" : "Create your first post"} href={workspacePath(workspaceId, "create")} />
          ) : (
            <ul className="flex flex-col gap-0.5">{upcoming.map(({ v, item, ch }) => (<li key={v.id}><Link href={workspacePath(workspaceId, `posts/${item.id}`)} className="flex items-center gap-2 py-1.5 text-sm hover:underline"><NetMark network={ch.network} size={14} /><span className="min-w-0 flex-1 truncate">{item.title}</span><span className="text-xs text-secondary">{v.scheduledAt ? formatInZone(v.scheduledAt, tz, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : ""}</span></Link></li>))}</ul>
          )}
          {upcoming.length > 0 && canCreate && (
            <Link href={workspacePath(workspaceId, "create")} className="mt-auto inline-block self-start pt-3 text-sm font-medium hover:underline">+ Schedule another post</Link>
          )}
        </Card>
        <Card title="Inbox" href={workspacePath(workspaceId, "inbox")} linkLabel="View inbox">
          {convs.recent.length === 0 ? (
            <Empty title="No open conversations" body={channels.length ? "Messages, comments, and mentions from your connected channels land here." : "Your messages, comments, and mentions will appear here once you connect your accounts."} cta={channels.length ? "Open inbox" : "Connect accounts"} href={workspacePath(workspaceId, channels.length ? "inbox" : "accounts")} />
          ) : (
            <>
              <p className="mb-2 text-xs text-secondary">{convs.unresolved} unresolved · {convs.unread} unread · {convs.assignedToMe} assigned to you</p>
              <ul className="flex flex-col gap-0.5">{convs.recent.map((c) => (<li key={c.id}><Link href={workspacePath(workspaceId, `inbox/${c.id}`)} className="flex items-center gap-2 py-1.5 text-sm hover:underline"><NetMark network={c.network} size={14} /><span className={`shrink-0 ${c.unread ? "font-semibold" : ""}`}>{c.name}</span><span className="min-w-0 flex-1 truncate text-secondary">{c.preview}</span><span className="text-xs text-secondary">{c.lastAt}</span></Link></li>))}</ul>
            </>
          )}
        </Card>
        <Card title="Recommendations" href={workspacePath(workspaceId, "analytics/recommendations")} linkLabel="View all">
          <RecommendationsPulse workspaceId={workspaceId} recs={recs} hasChannels={channels.length > 0} hasPublished={recentPublished.length > 0} />
        </Card>
        <Card title="Top posts" href={workspacePath(workspaceId, "analytics")} linkLabel="View analytics">
          <TopPostsBody workspaceId={workspaceId} tz={tz} recent={recentPublished.map(({ item }) => ({ id: item.id, title: item.title }))} />
        </Card>
        <Card title="Campaigns" href={workspacePath(workspaceId, "campaigns")} linkLabel="View all">
          <CampaignsBody workspaceId={workspaceId} tz={tz} />
        </Card>
      </div>

      <section className="mt-5 flex flex-col gap-3 rounded-box border border-base-300 bg-base-200 p-5 md:flex-row md:items-center md:justify-between" aria-label="Help">
        <div><h2 className="text-base font-semibold">Need help getting started?</h2><p className="text-sm text-secondary">Read the guides, or email our support team.</p></div>
        <div className="flex flex-wrap gap-2"><a href="https://rocketease.com/help" className={buttonClasses({ variant: "outline", color: "neutral", size: "sm" })}>View help center</a><a href="mailto:support@rocketease.com" className={buttonClasses({ variant: "outline", color: "neutral", size: "sm" })}>Contact support</a></div>
      </section>
    </div>
  );
}
