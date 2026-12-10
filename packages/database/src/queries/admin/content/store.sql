-- A file, kept: a document of the media type it was uploaded as, with how
-- much it holds and where the store it was put in reads it. It is filed in
-- a folder, or at the top when none is named.
INSERT INTO content (slug, title, description, folder_id, mime, size, url)
VALUES (:slug, :title, :description, :folder_id, :mime, :size::bigint, :url)
RETURNING id, slug, created_at;
