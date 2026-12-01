-- Every post has a title (2026-11-30). Names the rows that never got one the way
-- lib/content-title.ts deriveTitle does, so they stay recognised as auto titles.
-- Idempotent: the WHERE matches nothing once it has run.
WITH firsts AS (
  SELECT c."id",
    (SELECT x.l
       FROM (SELECT btrim(regexp_replace(t.line, '\s+', ' ', 'g')) AS l, t.ord
               FROM regexp_split_to_table(c."shared_text", E'\n') WITH ORDINALITY AS t(line, ord)) x
      WHERE x.l <> ''
      ORDER BY x.ord
      LIMIT 1) AS line
  FROM "content_item" c
  WHERE c."title" IS NULL OR btrim(c."title") = '' OR c."title" = 'Untitled post'
), cut AS (
  SELECT f."id", f.line, left(f.line, 60) AS head,
    CASE WHEN strpos(reverse(left(f.line, 60)), ' ') > 0
      THEN length(left(f.line, 60)) - strpos(reverse(left(f.line, 60)), ' ')
      ELSE -1 END AS space
  FROM firsts f
)
UPDATE "content_item" c
SET "title" = CASE
  WHEN cut.line IS NULL THEN 'Post · ' || to_char(c."created_at" AT TIME ZONE 'UTC', 'FMDD Mon')
  WHEN length(cut.line) <= 60 THEN cut.line
  WHEN cut.space > 30 THEN rtrim(left(cut.head, cut.space)) || '…'
  ELSE rtrim(cut.head) || '…'
END
FROM cut
WHERE c."id" = cut."id";
