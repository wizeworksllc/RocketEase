/*
 * Ready-made face portraits live in the workspace's storage only because a
 * performance job needs them there. They are not the customer's pictures, so
 * no library list shows them.
 */
import { and, eq, isNotNull, notInArray } from "drizzle-orm";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { presenter } from "@/db/schema/ugc";

/** A WHERE clause: this asset is not a ready-made face portrait. */
export const notStockPortrait = (workspaceId: string) =>
  notInArray(asset.id, db.select({ id: presenter.portraitAssetId }).from(presenter).where(and(eq(presenter.workspaceId, workspaceId), isNotNull(presenter.stockKey))));
