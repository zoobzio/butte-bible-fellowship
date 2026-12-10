-- The file a path of the content names: `path` is its steps as a JSON
-- array, the names of the folders from the top down and last the file's
-- own name. The folders are walked a step to a name, as the admin walks
-- them, and the file is the document of that name filed in the folder
-- they come to, or at the top where the path is its name alone. A path a
-- folder is missing from finds nothing, as does one that names a folder,
-- an article, which is no file and is read by its slug, or nothing. No
-- two documents share a path, so it finds one file or none.
WITH RECURSIVE walk AS (
  SELECT 0 AS depth, NULL::bigint AS id
  UNION ALL
  SELECT walk.depth + 1, folders.id
  FROM walk
  JOIN folders
    ON folders.parent_id IS NOT DISTINCT FROM walk.id
    AND folders.name = :path::jsonb ->> walk.depth
  WHERE walk.depth < jsonb_array_length(:path::jsonb) - 1
)
SELECT content.mime, content.size, content.url, content.updated_at
FROM walk
JOIN content
  ON content.folder_id IS NOT DISTINCT FROM walk.id
  AND content.slug = :path::jsonb ->> walk.depth
WHERE walk.depth = jsonb_array_length(:path::jsonb) - 1
  AND content.mime <> 'application/vnd.bbf.article+json';
