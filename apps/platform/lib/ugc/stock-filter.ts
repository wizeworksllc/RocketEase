/*
 * Ready-made face portraits live in the workspace's storage only because a
 * performance job needs them there. They are not the customer's pictures, so
 * no library list shows them.
 */
import { and, eq, isNotNull, notInArray, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { asset } from "@/db/schema/assets";
import { presenter } from "@/db/schema/ugc";

/** A WHERE clause: this asset is not a ready-made face portrait. */
export const notStockPortrait = (workspaceId: string) =>
  notInArray(asset.id, db.select({ id: presenter.portraitAssetId }).from(presenter).where(and(eq(presenter.workspaceId, workspaceId), isNotNull(presenter.stockKey))));

/** The provenance step that marks the joined speech track a cut is captioned from. */
export const SPEECH_JOINED = "lines joined for captions";

/**
 * A WHERE clause for the Media library: hides the parts a talking video is made
 * from (each line's voice and clip, the joined speech, ready-made faces). The
 * finished cut is derived from a part, so it stays.
 */
export const notMakingPart = (workspaceId: string): SQL =>
  and(
    notStockPortrait(workspaceId),
    sql`not coalesce(${asset.derivedFromAssetId} is null and ${asset.mediaJobId} in (select id from media_job where idempotency_key like 'ugc\_%'), false)`,
    sql`not coalesce(${asset.provenance}->'chain' @> ${JSON.stringify([{ action: SPEECH_JOINED }])}::jsonb, false)`,
  )!;
