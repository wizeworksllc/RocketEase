/*
 * Writing what the import found. A found post is a content item (origin
 * "network_app") with one published variant and its remote publication, so
 * Posts, the Calendar, the Grid and Analytics read it with no special path.
 * The remote publication is unique per channel and id: a second check inserts nothing.
 */
import { and, eq, sql, TransactionRollbackError } from "drizzle-orm";
import type { RecentPost } from "@rocketease/providers";
import { db } from "@/db";
import { contentItem, postVariant, remotePublication } from "@/db/schema/content";
import { copyCover, coverKeyBase } from "./cover";
import { foundInfo } from "./found";
import { foundTitle } from "./match";

export type FoundChannel = { id: string; organizationId: string; workspaceId: string };

/** One found post, written whole or not at all. Returns false when another check got there first. */
export async function saveFound(ch: FoundChannel, post: RecentPost, now: Date): Promise<boolean> {
  const coverKey = await copyCover(post.coverUrl, coverKeyBase(ch, post.remoteId));
  const publishedAt = new Date(post.publishedAt);
  const outside = { foundAt: now.toISOString(), coverKey, durationSeconds: post.durationSeconds ?? null, width: post.width ?? null, height: post.height ?? null };
  return db.transaction(async (tx) => {
    const [item] = await tx.insert(contentItem).values({ organizationId: ch.organizationId, workspaceId: ch.workspaceId, origin: "network_app", title: foundTitle(post), sharedText: post.text, status: "published", scheduledAt: publishedAt, updatedAt: publishedAt }).returning({ id: contentItem.id });
    const [variant] = await tx.insert(postVariant).values({ organizationId: ch.organizationId, workspaceId: ch.workspaceId, contentItemId: item.id, channelId: ch.id, format: post.format, status: "published", publishedAt, scheduledAt: publishedAt, remoteId: post.remoteId, remoteUrl: post.url ?? null, settings: { outside } }).returning({ id: postVariant.id });
    const [pub] = await tx.insert(remotePublication).values({ variantId: variant.id, channelId: ch.id, remoteId: post.remoteId, url: post.url ?? null, publishedAt }).onConflictDoNothing().returning({ id: remotePublication.id });
    if (!pub) tx.rollback();
    return true;
  }).catch((e: unknown) => (e instanceof TransactionRollbackError ? false : Promise.reject(e)));
}

/** Our own post, known until now by another id (an Only-me publish_id): give it the network's real id. */
export async function claimOurs(channelId: string, variantId: string, oldRemoteId: string, post: RecentPost) {
  await db.transaction(async (tx) => {
    await tx.update(postVariant).set({ remoteId: post.remoteId, remoteUrl: post.url ?? null, updatedAt: new Date() }).where(eq(postVariant.id, variantId));
    await tx.update(remotePublication).set({ remoteId: post.remoteId, url: post.url ?? null, lastCheckedAt: new Date() }).where(and(eq(remotePublication.channelId, channelId), eq(remotePublication.variantId, variantId), eq(remotePublication.remoteId, oldRemoteId)));
  });
}

/** A found post whose picture could not be copied before gets another try; its caption follows edits made on the phone. */
export async function refreshFound(ch: FoundChannel, post: RecentPost) {
  const [row] = await db.select({ v: postVariant, itemId: contentItem.id }).from(postVariant).innerJoin(contentItem, eq(contentItem.id, postVariant.contentItemId))
    .where(and(eq(postVariant.channelId, ch.id), eq(postVariant.remoteId, post.remoteId), eq(contentItem.origin, "network_app")));
  if (!row) return;
  const info = foundInfo(row.v.settings);
  if (info && !info.coverKey && post.coverUrl) {
    const coverKey = await copyCover(post.coverUrl, coverKeyBase(ch, post.remoteId));
    if (coverKey) await db.update(postVariant).set({ settings: sql`jsonb_set(${postVariant.settings}, '{outside,coverKey}', to_jsonb(${coverKey}::text))`, updatedAt: new Date() }).where(eq(postVariant.id, row.v.id));
  }
  // Posts sorts by updatedAt; a found post keeps its place by when it went live.
  await db.update(contentItem).set({ sharedText: post.text }).where(and(eq(contentItem.id, row.itemId), sql`${contentItem.sharedText} is distinct from ${post.text}`));
}
