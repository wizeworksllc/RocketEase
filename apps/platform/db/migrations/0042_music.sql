CREATE TABLE "music_mix" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"workspace_id" text NOT NULL,
	"fingerprint" text NOT NULL,
	"video_asset_id" text NOT NULL,
	"choice" jsonb NOT NULL,
	"state" text DEFAULT 'queued' NOT NULL,
	"output_asset_id" text,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "music_track" (
	"catalog" text NOT NULL,
	"track_id" text NOT NULL,
	"preview_url" text,
	"preview_expires_at" timestamp with time zone,
	"file_key" text,
	"file_mime" text,
	"file_bytes" integer,
	"downloaded_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "music_track_catalog_track_id_pk" PRIMARY KEY("catalog","track_id")
);
--> statement-breakpoint
ALTER TABLE "music_mix" ADD CONSTRAINT "music_mix_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "music_mix" ADD CONSTRAINT "music_mix_workspace_id_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspace"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "music_mix" ADD CONSTRAINT "music_mix_video_asset_id_asset_id_fk" FOREIGN KEY ("video_asset_id") REFERENCES "public"."asset"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "music_mix" ADD CONSTRAINT "music_mix_output_asset_id_asset_id_fk" FOREIGN KEY ("output_asset_id") REFERENCES "public"."asset"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "music_mix_fingerprint_uq" ON "music_mix" USING btree ("workspace_id","fingerprint");