CREATE TABLE "music_vendor_call" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"catalog" text NOT NULL,
	"kind" text NOT NULL,
	"track_id" text NOT NULL,
	"credits" integer NOT NULL,
	"organization_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "feature_grant" ADD COLUMN "granted_by_operator" text;--> statement-breakpoint
ALTER TABLE "music_vendor_call" ADD CONSTRAINT "music_vendor_call_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE set null ON UPDATE no action;