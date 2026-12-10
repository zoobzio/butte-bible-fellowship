-- A page of the site: an article, by its slug. A file of the content is
-- no page, and is read where its store keeps it.
SELECT slug, title, description, body
FROM content
WHERE slug = :slug
  AND mime = 'application/vnd.bbf.article+json';
