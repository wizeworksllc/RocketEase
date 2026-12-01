/*
 * UGC video (M12.8): presenters, and the videos they speak in.
 *
 * A presenter is a portrait plus a stance on consent. `synthetic` is a person
 * a model invented, so nobody's likeness is used and no consent applies.
 * `likeness` is a real person's photo, and carries the same consent block as
 * a cloned voice (voice.ts): named person, evidence, authoriser, scope, expiry.
 *
 * A UGC video is a SCRIPT. Takes are not stored: each line's voice and clip
 * are media_job rows found by a key derived from the line (lib/ugc/keys.ts),
 * so editing one line re-spends on that line only.
 */
import { sql } from "drizzle-orm";
import { index, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import type { CaptionLook } from "@/lib/media/plan/types";
import { organization, user } from "./auth";
import { workspace } from "./app";
import { asset } from "./assets";
import { contentItem } from "./content";
import type { ConsentScope } from "./voice";

const id = (name = "id") =>
  text(name)
    .primaryKey()
    .default(sql`gen_random_uuid()`);
const now = (name: string) => timestamp(name, { withTimezone: true }).notNull().defaultNow();

export const PRESENTER_KINDS = ["synthetic", "likeness"] as const;
export type PresenterKind = (typeof PRESENTER_KINDS)[number];

export const presenter = pgTable(
  "presenter",
  {
    id: id(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    workspaceId: text("workspace_id").notNull().references(() => workspace.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    kind: text("kind").$type<PresenterKind>().notNull().default("synthetic"),
    portraitAssetId: text("portrait_asset_id").notNull().references(() => asset.id, { onDelete: "cascade" }),
    /** How this presenter moves, sent with every line. */
    direction: text("direction"),
    /** The stock voice this presenter speaks in by default. */
    voiceModelKey: text("voice_model_key"),
    vendorVoice: text("vendor_voice"),
    /** A ready-made face RocketEase ships ("sam"), seeded once per workspace. Null for your own. */
    stockKey: text("stock_key"),

    /* --- consent: null for a synthetic presenter, all required for a likeness --- */
    consentPersonName: text("consent_person_name"),
    consentEvidenceAssetId: text("consent_evidence_asset_id").references(() => asset.id, { onDelete: "set null" }),
    authorisedByUserId: text("authorised_by_user_id").references(() => user.id, { onDelete: "set null" }),
    authorisedAt: timestamp("authorised_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    scope: text("scope").$type<ConsentScope>().notNull().default("organic"),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    revokedReason: text("revoked_reason"),

    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: now("created_at"),
    updatedAt: now("updated_at"),
  },
  (t) => [index("presenter_ws_idx").on(t.workspaceId), uniqueIndex("presenter_stock_uq").on(t.workspaceId, t.stockKey)],
);

export type Presenter = typeof presenter.$inferSelect;

export const UGC_STATES = ["draft", "rendering", "ready", "failed"] as const;
export type UgcState = (typeof UGC_STATES)[number];

/** One spoken line. A cutaway shows something else while the voice goes on. */
export type UgcLine = { id: string; speaker: "presenter" | "cutaway"; text: string; cutawayAssetId?: string };

/** What the script was written from, kept so it can be written again. */
export type UgcBrief = { product: string; audience: string; angle: string; seconds: number };

/** Burned-in captions for one video: on or off, and how they look. */
export type UgcCaptions = { on: boolean; look: CaptionLook };

/** This video's end card. Null: the brand's (on or off as set in Brand). `cta` null: the brand's line. */
export type UgcEndCard = { on: boolean; cta: string | null };

export const ugcVideo = pgTable(
  "ugc_video",
  {
    id: id(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    workspaceId: text("workspace_id").notNull().references(() => workspace.id, { onDelete: "cascade" }),
    title: text("title").notNull().default("Untitled UGC video"),
    presenterId: text("presenter_id").references(() => presenter.id, { onDelete: "set null" }),
    voiceModelKey: text("voice_model_key"),
    vendorVoice: text("vendor_voice"),
    lines: jsonb("lines").$type<UgcLine[]>().notNull().default([]),
    brief: jsonb("brief").$type<UgcBrief | null>(),
    /** Null means the brand's default look, captions on. */
    captions: jsonb("captions").$type<UgcCaptions | null>(),
    endCard: jsonb("end_card").$type<UgcEndCard | null>(),
    /** Who may see the finished ad. Paid needs paid-scope consent. */
    usage: text("usage").$type<"organic" | "paid">().notNull().default("organic"),
    state: text("state").$type<UgcState>().notNull().default("draft"),
    error: text("error"),
    /** The draft the finished cut lives on, opened in the plan editor. */
    contentItemId: text("content_item_id").references(() => contentItem.id, { onDelete: "set null" }),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    /** Who last pressed "Make video": the spend is theirs, and so is the audit row. */
    renderedByUserId: text("rendered_by_user_id").references(() => user.id, { onDelete: "set null" }),
    renderStartedAt: timestamp("render_started_at", { withTimezone: true }),
    createdAt: now("created_at"),
    updatedAt: now("updated_at"),
  },
  (t) => [index("ugc_video_ws_idx").on(t.workspaceId, t.updatedAt)],
);

export type UgcVideo = typeof ugcVideo.$inferSelect;
