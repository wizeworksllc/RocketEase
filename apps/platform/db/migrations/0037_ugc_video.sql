CREATE TABLE "presenter" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"workspace_id" text NOT NULL,
	"label" text NOT NULL,
	"kind" text DEFAULT 'synthetic' NOT NULL,
	"portrait_asset_id" text NOT NULL,
	"direction" text,
	"voice_model_key" text,
	"vendor_voice" text,
	"consent_person_name" text,
	"consent_evidence_asset_id" text,
	"authorised_by_user_id" text,
	"authorised_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"scope" text DEFAULT 'organic' NOT NULL,
	"revoked_at" timestamp with time zone,
	"revoked_reason" text,
	"created_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ugc_video" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" text NOT NULL,
	"workspace_id" text NOT NULL,
	"title" text DEFAULT 'Untitled UGC video' NOT NULL,
	"presenter_id" text,
	"voice_model_key" text,
	"vendor_voice" text,
	"lines" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"brief" jsonb,
	"usage" text DEFAULT 'organic' NOT NULL,
	"state" text DEFAULT 'draft' NOT NULL,
	"error" text,
	"content_item_id" text,
	"created_by_user_id" text,
	"rendered_by_user_id" text,
	"render_started_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "presenter" ADD CONSTRAINT "presenter_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "presenter" ADD CONSTRAINT "presenter_workspace_id_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspace"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "presenter" ADD CONSTRAINT "presenter_portrait_asset_id_asset_id_fk" FOREIGN KEY ("portrait_asset_id") REFERENCES "public"."asset"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "presenter" ADD CONSTRAINT "presenter_consent_evidence_asset_id_asset_id_fk" FOREIGN KEY ("consent_evidence_asset_id") REFERENCES "public"."asset"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "presenter" ADD CONSTRAINT "presenter_authorised_by_user_id_user_id_fk" FOREIGN KEY ("authorised_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "presenter" ADD CONSTRAINT "presenter_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ugc_video" ADD CONSTRAINT "ugc_video_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ugc_video" ADD CONSTRAINT "ugc_video_workspace_id_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspace"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ugc_video" ADD CONSTRAINT "ugc_video_presenter_id_presenter_id_fk" FOREIGN KEY ("presenter_id") REFERENCES "public"."presenter"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ugc_video" ADD CONSTRAINT "ugc_video_content_item_id_content_item_id_fk" FOREIGN KEY ("content_item_id") REFERENCES "public"."content_item"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ugc_video" ADD CONSTRAINT "ugc_video_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ugc_video" ADD CONSTRAINT "ugc_video_rendered_by_user_id_user_id_fk" FOREIGN KEY ("rendered_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "presenter_ws_idx" ON "presenter" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "ugc_video_ws_idx" ON "ugc_video" USING btree ("workspace_id","updated_at");