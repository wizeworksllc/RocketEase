import "server-only";
/*
 * The "Posts made outside RocketEase" panel on a Connected accounts row: the
 * account's choice, when it last checked, and how many posts it has found.
 */
import { and, count, eq, inArray } from "drizzle-orm";
import { outsideSupport } from "@rocketease/providers/client";
import { db } from "@/db";
import { syncCursor } from "@/db/schema/connections";
import { contentItem, postVariant } from "@/db/schema/content";
import { OUTSIDE_RESOURCE } from "@/lib/outside/import";
import { readOutsideSettings } from "@/lib/outside/settings";
import { stampLabel } from "./format";
import type { OutsideRow } from "./types";

type Ch = { id: string; network: string; settings: Record<string, unknown> };

export async function outsideRows(chans: Ch[], tz: string): Promise<Map<string, OutsideRow>> {
  const able = chans.filter((c) => outsideSupport(c.network).state === "yes");
  const out = new Map<string, OutsideRow>();
  if (!able.length) return out;
  const ids = able.map((c) => c.id);
  const [cursors, found] = await Promise.all([
    db.select().from(syncCursor).where(and(inArray(syncCursor.channelId, ids), eq(syncCursor.resource, OUTSIDE_RESOURCE))),
    db.select({ channelId: postVariant.channelId, n: count() }).from(postVariant).innerJoin(contentItem, eq(contentItem.id, postVariant.contentItemId))
      .where(and(inArray(postVariant.channelId, ids), eq(contentItem.origin, "network_app"))).groupBy(postVariant.channelId),
  ]);
  for (const c of able) {
    const cur = cursors.find((x) => x.channelId === c.id);
    const s = readOutsideSettings(c.settings);
    out.set(c.id, { channelId: c.id, enabled: s.enabled, horizon: s.horizon, lastCheck: cur?.lastSuccessAt ? stampLabel(cur.lastSuccessAt, tz) : null, found: Number(found.find((f) => f.channelId === c.id)?.n ?? 0), error: cur?.lastError ?? null });
  }
  return out;
}
