import { and, desc, eq, ilike, inArray, isNull, lt, ne, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { asset, type tag } from "@/db/schema/assets";
import { contentItem, postVariant } from "@/db/schema/content";
import { channel } from "@/db/schema/connections";
import { notMakingPart } from "@/lib/ugc/stock-filter";

export type SP = { q?: string; tab?: string; folder?: string; smart?: string; sort?: string; page?: string; asset?: string; tag?: string; ok?: string; error?: string };
export type TagRow = typeof tag.$inferSelect;
/** Asset id → network → how many live or scheduled variants use it. */
export type Usage = Map<string, Record<string, number>>;

/** Every library read starts here: this workspace, not deleted, not a part a talking video is made from. */
export const liveAssets = (workspaceId: string): SQL => and(eq(asset.workspaceId, workspaceId), isNull(asset.deletedAt), notMakingPart(workspaceId))!;

/** Missing alt text or not cleanly scanned: the "Needs review" rule, in one place. */
export const needsReview = (): SQL => or(isNull(asset.altText), eq(asset.altText, ""), ne(asset.scanStatus, "clean"))!;

export async function assetUsage(workspaceId: string): Promise<Usage> {
  const rows = await db
    .select({ assetIds: contentItem.sharedAssetIds, override: postVariant.assetIdsOverride, network: channel.network })
    .from(postVariant)
    .innerJoin(contentItem, eq(contentItem.id, postVariant.contentItemId))
    .innerJoin(channel, eq(channel.id, postVariant.channelId))
    .where(and(eq(postVariant.workspaceId, workspaceId), inArray(postVariant.status, ["scheduled", "publishing", "published"])));
  const usage: Usage = new Map();
  for (const r of rows) for (const id of r.override ?? r.assetIds) {
    const m = usage.get(id) ?? {};
    m[r.network] = (m[r.network] ?? 0) + 1;
    usage.set(id, m);
  }
  return usage;
}

/** The page's tab, collection, tag, search and smart filters as WHERE clauses. */
export function filtersFor(live: SQL, sp: SP, tags: TagRow[], usage: Usage): SQL[] {
  const where = [live];
  const tagged = sp.tag ? tags.find((t) => t.name === sp.tag) : undefined;
  if (sp.tab === "images") where.push(eq(asset.kind, "image"));
  if (sp.tab === "videos") where.push(eq(asset.kind, "video"));
  if (sp.folder) where.push(eq(asset.folderId, sp.folder));
  if (tagged) where.push(sql`${asset.tagIds} ? ${tagged.id}`);
  if (sp.q) where.push(or(ilike(asset.fileName, `%${sp.q}%`), ilike(asset.title, `%${sp.q}%`), ilike(asset.altText, `%${sp.q}%`), ilike(asset.caption, `%${sp.q}%`))!);
  if (sp.smart === "expiring") where.push(lt(asset.rightsExpiresAt, sql`now() + interval '30 days'`));
  if (sp.smart === "review") where.push(needsReview());
  if (sp.smart === "unused" && usage.size) where.push(sql`${asset.id} not in ${[...usage.keys()]}`);
  if (sp.smart === "used" && usage.size) where.push(inArray(asset.id, [...usage.keys()]));
  return where;
}

export const orderFor = (sort?: string) =>
  sort === "oldest" ? asset.createdAt : sort === "name" ? asset.fileName : sort === "size" ? desc(asset.bytes) : desc(asset.createdAt);
