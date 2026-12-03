/*
 * Music on posts (M15).
 *
 * `music_track` is a CACHE of what the vendor charges for: a preview URL (charged
 * per call, valid 24 h) and the licensed file (charged per download). `scope` is ""
 * while one download serves every customer, or the organization id when
 * MUSIC_SHARED_DOWNLOADS=false (lib/music/scope.ts).
 *
 * `music_mix` is one video with one music choice mixed in. Keyed by a fingerprint
 * of everything that changes the output, so a reschedule reuses a finished mix
 * and an edit makes a new one.
 */
import { sql } from "drizzle-orm";
import { integer, jsonb, numeric, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { organization } from "./auth";
import { workspace } from "./app";
import { asset } from "./assets";
import type { LibraryMusic } from "@/lib/music/choice";

const now = (name: string) => timestamp(name, { withTimezone: true }).notNull().defaultNow();

export const musicTrack = pgTable(
  "music_track",
  {
    catalog: text("catalog").notNull(),
    trackId: text("track_id").notNull(),
    scope: text("scope").notNull().default(""),
    previewUrl: text("preview_url"),
    previewExpiresAt: timestamp("preview_expires_at", { withTimezone: true }),
    /** Storage key of the licensed file, written once. */
    fileKey: text("file_key"),
    fileMime: text("file_mime"),
    fileBytes: integer("file_bytes"),
    downloadedAt: timestamp("downloaded_at", { withTimezone: true }),
    updatedAt: now("updated_at"),
  },
  (t) => [primaryKey({ columns: [t.catalog, t.trackId, t.scope] })],
);

export const MUSIC_MIX_STATES = ["queued", "ready", "failed"] as const;
export type MusicMixState = (typeof MUSIC_MIX_STATES)[number];

export const musicMix = pgTable(
  "music_mix",
  {
    id: text("id").primaryKey().default(sql`gen_random_uuid()`),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    workspaceId: text("workspace_id").notNull().references(() => workspace.id, { onDelete: "cascade" }),
    fingerprint: text("fingerprint").notNull(),
    /** The post's video; null when the mix MAKES the video from its photos. */
    videoAssetId: text("video_asset_id").references(() => asset.id, { onDelete: "cascade" }),
    /** Photos, in post order, for a photos → short video mix (lib/music/slideshow.ts). */
    photoAssetIds: jsonb("photo_asset_ids").$type<string[]>(),
    choice: jsonb("choice").$type<LibraryMusic>().notNull(),
    state: text("state", { enum: MUSIC_MIX_STATES }).notNull().default("queued"),
    outputAssetId: text("output_asset_id").references(() => asset.id, { onDelete: "set null" }),
    /** In the person's words; never a raw ffmpeg or vendor payload. */
    error: text("error"),
    createdAt: now("created_at"),
    updatedAt: now("updated_at"),
  },
  (t) => [uniqueIndex("music_mix_fingerprint_uq").on(t.workspaceId, t.fingerprint)],
);

export type MusicMix = typeof musicMix.$inferSelect;

export const MUSIC_CALL_KINDS = ["preview", "download"] as const;

/**
 * One row per CHARGED call to a music vendor. The free Epidemic credits do not
 * renew, so the operator console counts these to say how many are left.
 */
export const musicVendorCall = pgTable("music_vendor_call", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()`),
  catalog: text("catalog").notNull(),
  kind: text("kind", { enum: MUSIC_CALL_KINDS }).notNull(),
  trackId: text("track_id").notNull(),
  credits: integer("credits").notNull(),
  /** What the call cost us in dollars (MUSIC_DOWNLOAD_COST_USD); null = not known, never 0. */
  costUsd: numeric("cost_usd", { precision: 12, scale: 6 }),
  organizationId: text("organization_id").references(() => organization.id, { onDelete: "set null" }),
  createdAt: now("created_at"),
});
