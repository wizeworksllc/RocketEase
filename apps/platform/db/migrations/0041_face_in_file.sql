ALTER TABLE "asset" ADD COLUMN "presenter_ids" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
-- Backfill: a file made by a face job (or derived from one, which copies its media_job_id) carries that face.
UPDATE "asset" AS a SET "presenter_ids" = jsonb_build_array(j."spec"->>'presenterId')
FROM "media_job" AS j
WHERE a."media_job_id" = j."id" AND j."spec" ? 'presenterId' AND coalesce(j."spec"->>'presenterId', '') <> '';
