# B-019 — Moving a file to the trash was never blocked by the posts that use it

- **Severity:** P1 — a control that does not control: a file used by a scheduled post
  could be moved to the trash, and the post then lost its media.
- **Found:** 2026-12-08, while adding lint to the platform (the unused `_assetId` argument).
- **Status:** fixed.

## What happened

Trashing a file in Media is meant to stop with "This asset is used by N scheduled or
published posts. Remove it from those first." The count came from `assetReferences`
(`apps/platform/lib/actions/assets.ts`), a placeholder from before posts existed
("post variants arrive in M2"). It always answered 0, so the check never stopped anything.

## Fix

`assetReferences(workspaceId, assetId)` now counts the posts in the workspace, not deleted,
with a variant that is `scheduled`, `publishing` or `published` and that uses the file. A
variant uses its own list (`post_variant.asset_ids_override`), else the post's shared one
(`content_item.shared_asset_ids`) — the same rule the publish path uses.

Checked on Postgres (PGlite) with known rows: a file shared by one post and overridden into
another counts 2; a variant that overrides the file away does not count; a deleted post,
a draft and a post in another workspace do not count.
