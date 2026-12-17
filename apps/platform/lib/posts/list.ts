import "server-only";
/*
 * The Posts page's rows: one per content item, newest activity first, paged.
 * Counts per status group come from the same search, so a filter's number is
 * exactly the rows it shows.
 */
import { and, count, desc, eq, ilike, inArray, isNull, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { channel } from "@/db/schema/connections";
import { contentItem, postVariant } from "@/db/schema/content";
import { tileMedia } from "@/lib/grid/load-thumbs";
import { foundInfo } from "@/lib/outside/found";
import { presignGet } from "@/lib/storage";
import { GROUP_STATUSES, POST_GROUPS, groupOf, type PostGroup } from "./groups";

export const POSTS_PER_PAGE = 20;

export type PostChannel = { network: string; name: string };
export type PostRow = {
  id: string; title: string; text: string; status: string; group: PostGroup;
  updatedAt: Date; scheduledAt: Date | null; publishedAt: Date | null;
  channels: PostChannel[]; mediaKinds: string[]; thumbUrl: string | null; error: string | null;
  /** Set for a post made in a network's own app: that network, and when RocketEase found it. */
  found: { network: string; at: Date } | null;
};
export type PostList = { rows: PostRow[]; counts: Record<PostGroup | "all", number>; pages: number; outsideCount: number };

/** "Made in": anywhere, in RocketEase, or in a network's own app. */
export type MadeIn = "rocketease" | "network_app";
type Query = { workspaceId: string; group: PostGroup | null; q: string; page: number; assetId?: string | null; madeIn?: MadeIn | null };

/** A post uses a file when its shared media or any channel's own media holds it. */
const usesAsset = (assetId: string): SQL =>
  or(sql`${contentItem.sharedAssetIds} ? ${assetId}`, sql`exists (select 1 from ${postVariant} where ${postVariant.contentItemId} = ${contentItem.id} and ${postVariant.assetIdsOverride} ? ${assetId})`)!;

function searchWhere({ workspaceId, q, assetId }: Query): SQL {
  const parts = [eq(contentItem.workspaceId, workspaceId), isNull(contentItem.deletedAt)];
  const term = q.trim().replace(/[%_\\]/g, (c) => `\\${c}`);
  if (term) parts.push(or(ilike(contentItem.title, `%${term}%`), ilike(contentItem.sharedText, `%${term}%`))!);
  if (assetId) parts.push(usesAsset(assetId));
  return and(...parts)!;
}

const madeWhere = (where: SQL, madeIn: MadeIn | null | undefined): SQL => (madeIn ? and(where, eq(contentItem.origin, madeIn))! : where);

async function outsideCount(where: SQL): Promise<number> {
  const [row] = await db.select({ n: count() }).from(contentItem).where(madeWhere(where, "network_app"));
  return Number(row?.n ?? 0);
}

async function groupCounts(where: SQL): Promise<PostList["counts"]> {
  const rows = await db.select({ status: contentItem.status, n: count() }).from(contentItem).where(where).groupBy(contentItem.status);
  const counts = Object.fromEntries(POST_GROUPS.map((g) => [g, 0])) as PostList["counts"];
  counts.all = 0;
  for (const r of rows) { counts[groupOf(r.status)] += Number(r.n); counts.all += Number(r.n); }
  return counts;
}

export async function listPosts(query: Query): Promise<PostList> {
  const { group, page } = query;
  const searched = searchWhere(query);
  const where = madeWhere(searched, query.madeIn);
  const [counts, outside] = await Promise.all([groupCounts(where), outsideCount(searched)]);
  const filtered = group ? and(where, inArray(contentItem.status, GROUP_STATUSES[group]))! : where;
  const items = await db.select().from(contentItem).where(filtered).orderBy(desc(contentItem.updatedAt)).limit(POSTS_PER_PAGE).offset((page - 1) * POSTS_PER_PAGE);
  const total = group ? counts[group] : counts.all;
  return { rows: await toRows(items), counts, pages: Math.max(1, Math.ceil(total / POSTS_PER_PAGE)), outsideCount: outside };
}

type Item = typeof contentItem.$inferSelect;

async function toRows(items: Item[]): Promise<PostRow[]> {
  if (!items.length) return [];
  const ids = items.map((i) => i.id);
  const allAssets = [...new Set(items.flatMap((i) => i.sharedAssetIds))];
  const [variants, kinds, thumbs] = await Promise.all([
    db.select({ itemId: postVariant.contentItemId, publishedAt: postVariant.publishedAt, lastError: postVariant.lastError, settings: postVariant.settings, network: channel.network, name: channel.name })
      .from(postVariant).innerJoin(channel, eq(channel.id, postVariant.channelId)).where(inArray(postVariant.contentItemId, ids)),
    allAssets.length ? db.select({ id: asset.id, kind: asset.kind }).from(asset).where(inArray(asset.id, allAssets)) : Promise.resolve([]),
    tileMedia(items.flatMap((i) => i.sharedAssetIds.slice(0, 1)), new Map()),
  ]);
  const kindOf = new Map(kinds.map((k) => [k.id, k.kind as string]));
  const covers = await foundCovers(variants);
  return items.map((i) => {
    const vs = variants.filter((v) => v.itemId === i.id);
    const found = i.origin === "network_app" ? vs.map((v) => ({ v, info: foundInfo(v.settings) })).find((x) => x.info) : undefined;
    const published = vs.map((v) => v.publishedAt).filter((d): d is Date => Boolean(d)).sort((a, b) => b.getTime() - a.getTime());
    return {
      id: i.id, title: i.title, text: i.sharedText, status: i.status, group: groupOf(i.status),
      updatedAt: i.updatedAt, scheduledAt: i.scheduledAt, publishedAt: published[0] ?? null,
      channels: vs.map((v) => ({ network: v.network, name: v.name })),
      mediaKinds: found ? ["video"] : i.sharedAssetIds.map((a) => kindOf.get(a)).filter((k): k is string => Boolean(k)),
      thumbUrl: found ? covers.get(found.info!.coverKey ?? "") ?? null : i.sharedAssetIds[0] ? thumbs.get(i.sharedAssetIds[0])?.thumbUrl ?? null : null,
      error: vs.find((v) => v.lastError)?.lastError?.message ?? null,
      found: found ? { network: found.v.network, at: new Date(found.info!.foundAt) } : null,
    };
  });
}

/** Signed links for found posts' copied pictures, keyed by storage key. */
async function foundCovers(variants: { settings: Record<string, unknown> }[]): Promise<Map<string, string>> {
  const keys = variants.map((v) => foundInfo(v.settings)?.coverKey).filter((k): k is string => Boolean(k));
  return new Map(await Promise.all(keys.map(async (k) => [k, await presignGet(k)] as const)));
}
