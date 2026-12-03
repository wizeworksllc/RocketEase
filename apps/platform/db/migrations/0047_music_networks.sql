ALTER TABLE "music_track" ADD COLUMN "scope" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "music_track" DROP CONSTRAINT "music_track_catalog_track_id_pk";--> statement-breakpoint
ALTER TABLE "music_track" ADD CONSTRAINT "music_track_catalog_track_id_scope_pk" PRIMARY KEY("catalog","track_id","scope");--> statement-breakpoint
ALTER TABLE "music_mix" ALTER COLUMN "video_asset_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "music_mix" ADD COLUMN "photo_asset_ids" jsonb;--> statement-breakpoint
ALTER TABLE "music_vendor_call" ADD COLUMN "cost_usd" numeric(12, 6);
