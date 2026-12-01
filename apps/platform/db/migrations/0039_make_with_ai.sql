ALTER TABLE "presenter" ADD COLUMN "stock_key" text;--> statement-breakpoint
ALTER TABLE "ugc_video" ADD COLUMN "captions" jsonb;--> statement-breakpoint
CREATE UNIQUE INDEX "presenter_stock_uq" ON "presenter" USING btree ("workspace_id","stock_key");