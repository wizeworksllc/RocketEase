ALTER TABLE "voice" ALTER COLUMN "remote_voice_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "voice" ADD COLUMN "model_key" text;--> statement-breakpoint
ALTER TABLE "voice" ADD COLUMN "sample_asset_id" text;--> statement-breakpoint
ALTER TABLE "voice" ADD COLUMN "presenter_id" text;--> statement-breakpoint
ALTER TABLE "voice" ADD COLUMN "clone_job_id" text;--> statement-breakpoint
ALTER TABLE "voice" ADD COLUMN "test_job_id" text;--> statement-breakpoint
ALTER TABLE "voice" ADD CONSTRAINT "voice_sample_asset_id_asset_id_fk" FOREIGN KEY ("sample_asset_id") REFERENCES "public"."asset"("id") ON DELETE set null ON UPDATE no action;