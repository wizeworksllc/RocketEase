-- Opening Create used to save a draft every time, so people have empty drafts they never wrote.
-- Remove only drafts with nothing in them: no text, media, link, plan, channel copy, review or comment.
WITH empty AS (
  SELECT ci.id, ci.organization_id, ci.workspace_id
  FROM content_item ci
  WHERE ci.deleted_at IS NULL
    AND ci.status = 'draft'
    AND ci.shared_text = ''
    AND ci.shared_asset_ids = '[]'::jsonb
    AND ci.link IS NULL
    AND ci.ad_plan IS NULL
    AND ci.created_at < now() - interval '1 hour'
    AND (ci.title = 'Untitled post' OR ci.title ~ '^(Post|Video|Photo|Carousel|Ad) · [0-9]{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$')
    AND NOT EXISTS (
      SELECT 1 FROM post_variant pv WHERE pv.content_item_id = ci.id
        AND (pv.status <> 'draft' OR coalesce(pv.text_override, '') <> '' OR coalesce(pv.first_comment, '') <> '' OR pv.asset_ids_override IS NOT NULL OR pv.link_override IS NOT NULL)
    )
    AND NOT EXISTS (SELECT 1 FROM approval_request ar WHERE ar.content_item_id = ci.id)
    AND NOT EXISTS (SELECT 1 FROM "comment" c WHERE c.content_item_id = ci.id)
), gone AS (
  UPDATE content_item SET deleted_at = now(), status = 'canceled', updated_at = now()
  FROM empty WHERE content_item.id = empty.id
  RETURNING content_item.id, content_item.organization_id, content_item.workspace_id
)
INSERT INTO audit_event (organization_id, workspace_id, action, target_type, target_id, summary)
SELECT organization_id, workspace_id, 'content.delete', 'content_item', id, '{"note":"Empty draft removed: it was opened in Create and never written in."}'::jsonb
FROM gone;
