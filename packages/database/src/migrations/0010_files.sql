-- The content holds files: a document of any media type, uploaded as it
-- is, a picture or a PDF as much as an article written in the admin. The
-- content is where all that the church keeps for its site lives, sorted
-- into its folders. An article is still what is written in the admin's
-- editor, its tree kept here as its `body`. A file is kept whole in the
-- store the pictures are kept in, and its row holds where it is read, its
-- `url`, with what kind of file it is as its `mime` and how much it holds
-- as its `size`, which whoever uploads it writes with it.

-- A document is one or the other, and its media type says which: an
-- article has no file, and a file has one and nothing written on it. Its
-- slug is one step of a path, as a folder's name is: a file is named as it
-- was uploaded, `Bulletin 2026-12-06.pdf`, where an article's slug is
-- words joined by hyphens, which the API asks of it.
ALTER TABLE content
  ADD COLUMN url text,
  ADD CONSTRAINT content_slug_step CHECK (
    slug <> '' AND slug !~ '[/\\?#%]' AND slug NOT IN ('.', '..')
  ),
  ADD CONSTRAINT content_kept CHECK (
    CASE WHEN mime = 'application/vnd.bbf.article+json'
      THEN url IS NULL
      ELSE url IS NOT NULL AND url <> '' AND body IS NULL
    END
  );

-- A slug was its document's own among all the content, since the site
-- serves an article at its slug alone, wherever it is filed. That holds
-- for the articles still. A file is addressed by its path and no other
-- way, so its name is its own among what is beside it only, as a folder's
-- is: every folder may hold a `logo.png`. No two documents of either kind
-- share a path.
ALTER TABLE content DROP CONSTRAINT content_slug_key;

CREATE UNIQUE INDEX content_article_slug ON content (slug)
  WHERE mime = 'application/vnd.bbf.article+json';

CREATE UNIQUE INDEX content_folder_slug ON content (folder_id, slug)
  NULLS NOT DISTINCT;
