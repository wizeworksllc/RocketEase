ALTER TABLE "channel" ADD COLUMN "settings" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "content_item" ADD COLUMN "origin" text DEFAULT 'rocketease' NOT NULL;