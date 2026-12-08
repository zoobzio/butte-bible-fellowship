-- One branch of the tree of the site's pages, as the admin lists it: the
-- page at `path`, and the pages under it that the search lists. The first
-- row is the page itself, `own`, whatever the search makes of it, and no
-- row at all means no page is at the path. `found` is whether the search
-- finds the page itself: a page it does not find is listed for the pages
-- it holds alone, as what leads to them.
--
-- A search finds pages anywhere in the tree, and a branch lists what
-- leads to them: the pages under it the search finds, and those that
-- hold one it finds, however deep. `count` is how many a page holds that
-- are listed so, which is every page it holds with nothing searched for:
-- what says whether it opens onto a branch of its own.
--
-- The text typed is looked for in a page's title, slug, address and
-- description, whatever its case, and each word of it within an edit or
-- two of a word of the title.
WITH typed AS (
  SELECT CASE WHEN :q::text IS NULL THEN NULL
    ELSE '%' || like_escape(:q::text) || '%'
  END AS pattern
),
hits AS (
  SELECT pages.id, pages.path
  FROM pages, typed
  WHERE (typed.pattern IS NULL
      OR pages.title ILIKE typed.pattern
      OR pages.slug ILIKE typed.pattern
      OR pages.path ILIKE typed.pattern
      OR pages.description ILIKE typed.pattern
      OR words_near(pages.title, :q::text))
    -- A text column held, or not: the value, whatever its case, or whether
    -- the column is filled in, an empty one counted as missing; and the
    -- text it carries, or does not, or starts or ends with, as typed.
    AND (:title_is::text IS NULL OR CASE :title_is::text
      WHEN 'present' THEN nullif(pages.title, '') IS NOT NULL
      WHEN 'missing' THEN nullif(pages.title, '') IS NULL
      ELSE lower(pages.title) = lower(:title_is::text) END)
    AND (:title_not::text IS NULL OR CASE :title_not::text
      WHEN 'present' THEN nullif(pages.title, '') IS NULL
      WHEN 'missing' THEN nullif(pages.title, '') IS NOT NULL
      ELSE lower(pages.title) <> lower(:title_not::text) END)
    AND (:title_contains::text IS NULL OR pages.title ILIKE '%' || like_escape(:title_contains::text) || '%')
    AND (:title_not_contains::text IS NULL OR pages.title NOT ILIKE '%' || like_escape(:title_not_contains::text) || '%')
    AND (:title_starts_with::text IS NULL OR pages.title ILIKE like_escape(:title_starts_with::text) || '%')
    AND (:title_ends_with::text IS NULL OR pages.title ILIKE '%' || like_escape(:title_ends_with::text))
    AND (:slug_is::text IS NULL OR CASE :slug_is::text
      WHEN 'present' THEN nullif(pages.slug, '') IS NOT NULL
      WHEN 'missing' THEN nullif(pages.slug, '') IS NULL
      ELSE lower(pages.slug) = lower(:slug_is::text) END)
    AND (:slug_not::text IS NULL OR CASE :slug_not::text
      WHEN 'present' THEN nullif(pages.slug, '') IS NULL
      WHEN 'missing' THEN nullif(pages.slug, '') IS NOT NULL
      ELSE lower(pages.slug) <> lower(:slug_not::text) END)
    AND (:slug_contains::text IS NULL OR pages.slug ILIKE '%' || like_escape(:slug_contains::text) || '%')
    AND (:slug_not_contains::text IS NULL OR pages.slug NOT ILIKE '%' || like_escape(:slug_not_contains::text) || '%')
    AND (:slug_starts_with::text IS NULL OR pages.slug ILIKE like_escape(:slug_starts_with::text) || '%')
    AND (:slug_ends_with::text IS NULL OR pages.slug ILIKE '%' || like_escape(:slug_ends_with::text))
    AND (:kind_is::text IS NULL OR CASE :kind_is::text
      WHEN 'present' THEN nullif(pages.kind, '') IS NOT NULL
      WHEN 'missing' THEN nullif(pages.kind, '') IS NULL
      ELSE lower(pages.kind) = lower(:kind_is::text) END)
    AND (:kind_not::text IS NULL OR CASE :kind_not::text
      WHEN 'present' THEN nullif(pages.kind, '') IS NULL
      WHEN 'missing' THEN nullif(pages.kind, '') IS NOT NULL
      ELSE lower(pages.kind) <> lower(:kind_not::text) END)
    AND (:kind_contains::text IS NULL OR pages.kind ILIKE '%' || like_escape(:kind_contains::text) || '%')
    AND (:kind_not_contains::text IS NULL OR pages.kind NOT ILIKE '%' || like_escape(:kind_not_contains::text) || '%')
    AND (:kind_starts_with::text IS NULL OR pages.kind ILIKE like_escape(:kind_starts_with::text) || '%')
    AND (:kind_ends_with::text IS NULL OR pages.kind ILIKE '%' || like_escape(:kind_ends_with::text))
    AND (:status_is::text IS NULL OR pages.status = :status_is::text)
    AND (:status_not::text IS NULL OR pages.status <> :status_not::text)
    AND (:nav_is::boolean IS NULL OR pages.nav = :nav_is::boolean)
    AND (:nav_not::boolean IS NULL OR pages.nav <> :nav_not::boolean)
    AND (:updated_before::date IS NULL OR (pages.updated_at AT TIME ZONE :tz::text)::date < :updated_before::date)
    AND (:updated_after::date IS NULL OR (pages.updated_at AT TIME ZONE :tz::text)::date > :updated_after::date)
    AND (:updated_on::date IS NULL OR (pages.updated_at AT TIME ZONE :tz::text)::date = :updated_on::date)
    AND (:updated_on_or_after::date IS NULL OR (pages.updated_at AT TIME ZONE :tz::text)::date >= :updated_on_or_after::date)
    AND (:updated_on_or_before::date IS NULL OR (pages.updated_at AT TIME ZONE :tz::text)::date <= :updated_on_or_before::date)
),
-- What a branch lists: a page the search finds, or one over a page it
-- finds, by its address.
shown AS (
  SELECT pages.id, pages.parent_id
  FROM pages
  WHERE EXISTS (
    SELECT 1 FROM hits
    WHERE hits.id = pages.id
      OR left(hits.path, length(pages.path) + 1) = pages.path || '/'
  )
),
above AS (
  SELECT id FROM pages WHERE path = :path::text
)
-- The page itself first. Then those under it, sorted by the column `sort`
-- names in `direction`, and then as the site has them, by position.
SELECT pages.id, pages.parent_id, pages.slug, pages.position, pages.path,
  pages.title, pages.description, pages.nav, pages.status, pages.kind,
  pages.created_at, pages.updated_at,
  (SELECT count(*) FROM shown WHERE shown.parent_id = pages.id)::int AS count,
  pages.id IN (SELECT id FROM hits) AS found,
  pages.id = above.id AS own
FROM pages, above
WHERE pages.id = above.id
  OR (pages.parent_id = above.id AND pages.id IN (SELECT id FROM shown))
ORDER BY
  (pages.id = above.id) DESC,
  CASE WHEN :sort::text = 'position' AND :direction::text = 'asc' THEN pages.position END ASC,
  CASE WHEN :sort::text = 'position' AND :direction::text = 'desc' THEN pages.position END DESC,
  CASE WHEN :sort::text = 'title' AND :direction::text = 'asc' THEN pages.title END ASC,
  CASE WHEN :sort::text = 'title' AND :direction::text = 'desc' THEN pages.title END DESC,
  CASE WHEN :sort::text = 'slug' AND :direction::text = 'asc' THEN pages.slug END ASC,
  CASE WHEN :sort::text = 'slug' AND :direction::text = 'desc' THEN pages.slug END DESC,
  CASE WHEN :sort::text = 'status' AND :direction::text = 'asc' THEN pages.status END ASC,
  CASE WHEN :sort::text = 'status' AND :direction::text = 'desc' THEN pages.status END DESC,
  CASE WHEN :sort::text = 'kind' AND :direction::text = 'asc' THEN pages.kind END ASC,
  CASE WHEN :sort::text = 'kind' AND :direction::text = 'desc' THEN pages.kind END DESC,
  CASE WHEN :sort::text = 'created_at' AND :direction::text = 'asc' THEN pages.created_at END ASC,
  CASE WHEN :sort::text = 'created_at' AND :direction::text = 'desc' THEN pages.created_at END DESC,
  CASE WHEN :sort::text = 'updated_at' AND :direction::text = 'asc' THEN pages.updated_at END ASC,
  CASE WHEN :sort::text = 'updated_at' AND :direction::text = 'desc' THEN pages.updated_at END DESC,
  pages.position, pages.id;
