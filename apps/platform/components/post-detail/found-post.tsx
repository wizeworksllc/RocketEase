import Link from "next/link";
import { and, eq, isNull } from "drizzle-orm";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import { NETWORK_LABEL } from "@/components/composer/types";
import { AppPage, PageHeader } from "@/components/page-frame";
import { MadeInChip } from "@/components/posts/posts-list";
import { PostStatusChip } from "@/components/posts/status-chip";
import { db } from "@/db";
import { campaign } from "@/db/schema/campaigns";
import type { Channel } from "@/db/schema/connections";
import type { ContentItem, PostVariant } from "@/db/schema/content";
import { workspacePath } from "@/lib/nav";
import { foundInfo } from "@/lib/outside/found";
import { foundTotals } from "@/lib/outside/totals";
import { hasCapability, type WorkspaceContext } from "@/lib/session";
import { presignGet } from "@/lib/storage";
import { formatInZone, tzLabel } from "@/lib/time";
import { FoundActions } from "./found-actions";
import { FoundAside, FoundPerformance } from "./outside-panels";

type Props = { ctx: WorkspaceContext; item: ContentItem; variant: PostVariant; ch: Channel };

/** Mockup OutsidePost: a post made in a network's own app. Read-only here: no Edit, no schedule, no delete. */
export async function FoundPostPage({ ctx, item, variant, ch }: Props) {
  const workspaceId = ctx.workspace.id;
  const tz = ctx.workspace.timezone;
  const app = NETWORK_LABEL[ch.network] ?? ch.network;
  const info = foundInfo(variant.settings);
  const canCampaign = hasCapability(ctx.workspace, "campaigns.draft");
  const [totals, coverUrl, campaigns] = await Promise.all([
    variant.remoteId ? foundTotals(ch.id, variant.remoteId) : Promise.resolve({ values: {}, freshAt: null }),
    info?.coverKey ? presignGet(info.coverKey) : Promise.resolve(null),
    canCampaign ? db.select({ id: campaign.id, name: campaign.name }).from(campaign).where(and(eq(campaign.workspaceId, workspaceId), isNull(campaign.archivedAt))).orderBy(campaign.name) : Promise.resolve(null),
  ]);
  const published = variant.publishedAt ? `Published ${formatInZone(variant.publishedAt, tz)} · ${tzLabel(tz)}` : "Published";

  return (
    <AppPage>
      <nav className="text-sm text-secondary" aria-label="Breadcrumb"><Link href={workspacePath(workspaceId, "posts")} className="inline-block py-1 hover:underline">Posts</Link> <span className="mx-1">›</span> <span className="text-base-content">{item.title}</span></nav>
      <div className="mt-2">
        <PageHeader
          title={item.title}
          description={`${published} · on ${ch.handle ?? ch.name}`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <PostStatusChip status="published" group="published" />
              <MadeInChip network={ch.network} />
              {variant.remoteUrl && <a href={variant.remoteUrl} target="_blank" rel="noreferrer" className={buttonClasses({ size: "sm", variant: "outline", color: "neutral" })}>Open on {app}</a>}
              <FoundActions workspaceId={workspaceId} itemId={item.id} canCreate={hasCapability(ctx.workspace, "content.create")} campaigns={campaigns} currentCampaignId={item.campaignId} />
            </div>
          }
        />
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-6">
          <FoundPerformance totals={totals} app={app} network={ch.network} tz={tz} />
          <section className="rounded-box border border-base-300 p-5" aria-labelledby="content-h">
            <h2 id="content-h" className="text-base font-semibold">Content</h2>
            <div className="mt-3 flex flex-col gap-4 sm:flex-row">
              {coverUrl && <img src={coverUrl} alt={`Cover of the ${app} post`} className="h-48 w-28 shrink-0 rounded-field object-cover" />}
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{item.sharedText || <em className="text-secondary">No caption</em>}</p>
            </div>
          </section>
        </div>
        <div className="flex flex-col gap-6">
          <FoundAside workspaceId={workspaceId} app={app} foundAt={info ? new Date(info.foundAt) : item.createdAt} tz={tz} />
        </div>
      </div>
    </AppPage>
  );
}
