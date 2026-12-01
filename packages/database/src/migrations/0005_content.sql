-- The content: the documents written in the admin, and the folders whoever
-- writes them sorts them into however they like. It is addressed by its
-- path: the names of the folders from the top down to one, and under the
-- last of them a document's slug. A path is what the admin's address and
-- its API name a folder or a document by, so each name must stand as one
-- step of it, and a path must name one thing.

-- A folder: named, and inside another or at the top, under none. Its name
-- is its own among the folders beside it, the top's counted as beside one
-- another, and is one step of a path: it holds none of what an address
-- reads as something else, the slash and the backslash, which part one
-- step from the next, the question mark, which ends the path, the hash,
-- which ends the address, and the percent sign, which encodes the rest;
-- and it is neither of the two names an address reads as "here" and "the
-- folder above".
--
-- What a folder comes to is kept on its row, so that a listing reads it
-- and walks nothing: `size`, the bytes of every document under it, however
-- deep; `count`, how many folders and documents it holds itself; and its
-- `updated_at`, which is when it, or anything under it, was last changed.
-- Each write of a document or a folder brings the folders above it up to
-- date, one row to a level of its depth, whatever the content holds.
CREATE TABLE folders (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  parent_id bigint REFERENCES folders (id),
  name text NOT NULL CHECK (name <> ''),
  size bigint NOT NULL DEFAULT 0 CHECK (size >= 0),
  count int NOT NULL DEFAULT 0 CHECK (count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE NULLS NOT DISTINCT (parent_id, name),
  CONSTRAINT folders_name_step CHECK (
    name !~ '[/\\?#%]' AND name NOT IN ('.', '..')
  )
);

-- A document: named by its slug, with a title, a description and what is
-- written on it. The content is documents of every kind, a static asset of
-- the site as much as a page written in the admin, and what kind one is,
-- is its media type (its MIME type), lowercase, as it would be served:
-- nothing else says so, and no list of kinds is kept. An article, the rich
-- text the admin's editor writes as a tree, the site's own blocks among
-- its elements, is the site's own type, and what a document is made as
-- when nothing names another. A document carries no status: whatever is
-- written is on the site.
CREATE TABLE content (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- The folder it is filed in: none, and it is at the top. A folder that
  -- holds a document, or another folder, is not removed from under it.
  folder_id bigint REFERENCES folders (id),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text,
  mime text NOT NULL DEFAULT 'application/vnd.bbf.article+json'
    CONSTRAINT content_mime_check CHECK (
      mime ~ '^[a-z0-9][a-z0-9!#$&^_.+-]*/[a-z0-9][a-z0-9!#$&^_.+-]*$'
    ),
  body jsonb,
  -- How much it holds, in bytes. It is written with what the document
  -- holds, by whatever writes that, as each kind measures itself: an
  -- article is the bytes of its body as text, and none while it has no
  -- body.
  size bigint NOT NULL DEFAULT 0 CHECK (size >= 0),
  -- What the admin's free text is looked for in: the title, the slug, the
  -- description and what is written on the page, as one text.
  search text GENERATED ALWAYS AS (
    title
      || ' ' || slug
      || coalesce(' ' || description, '')
      || coalesce(' ' || hast_text(body), '')
  ) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX content_folder ON content (folder_id);

CREATE INDEX content_search ON content USING gin (search gin_trgm_ops);

-- A change under a folder, carried to it and to every folder above it:
-- `bytes` more, or fewer, and changed now. `entries` is how many more, or
-- fewer, the folder holds itself, which is no business of those above it.
-- Under no folder, at the top, there is nothing to carry it to.
CREATE FUNCTION folders_carry(held bigint, bytes bigint, entries int)
RETURNS void
LANGUAGE sql AS $$
  WITH RECURSIVE above AS (
    SELECT id, parent_id FROM folders WHERE id = held
    UNION ALL
    SELECT folders.id, folders.parent_id
    FROM folders
    JOIN above ON folders.id = above.parent_id
  )
  UPDATE folders
  SET size = folders.size + bytes,
      count = folders.count + CASE WHEN folders.id = held THEN entries ELSE 0 END,
      updated_at = now()
  WHERE folders.id IN (SELECT id FROM above);
$$;

-- A document written, filed elsewhere or removed: the folder it was in
-- gives up what it held, and the one it is in takes it on. Where it is
-- filed is all that changed of a document moved, and its folders are
-- changed by it all the same.
CREATE FUNCTION content_carried() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM folders_carry(NEW.folder_id, NEW.size, 1);
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM folders_carry(OLD.folder_id, -OLD.size, -1);
  ELSIF NEW.folder_id IS DISTINCT FROM OLD.folder_id THEN
    PERFORM folders_carry(OLD.folder_id, -OLD.size, -1);
    PERFORM folders_carry(NEW.folder_id, NEW.size, 1);
  ELSE
    PERFORM folders_carry(NEW.folder_id, NEW.size - OLD.size, 0);
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER content_carried
AFTER INSERT OR UPDATE OR DELETE ON content
FOR EACH ROW EXECUTE FUNCTION content_carried();

-- A folder made, renamed, moved or removed, carried to the folders above
-- it the same way, all it holds with it when it moves. What `folders_carry`
-- writes of a folder is neither its name nor where it is, so it sets off
-- nothing here.
CREATE FUNCTION folders_carried() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM folders_carry(NEW.parent_id, NEW.size, 1);
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM folders_carry(OLD.parent_id, -OLD.size, -1);
  ELSIF NEW.parent_id IS DISTINCT FROM OLD.parent_id THEN
    PERFORM folders_carry(OLD.parent_id, -NEW.size, -1);
    PERFORM folders_carry(NEW.parent_id, NEW.size, 1);
  ELSE
    PERFORM folders_carry(NEW.parent_id, 0, 0);
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER folders_made
AFTER INSERT OR DELETE ON folders
FOR EACH ROW EXECUTE FUNCTION folders_carried();

CREATE TRIGGER folders_placed
AFTER UPDATE OF name, parent_id ON folders
FOR EACH ROW EXECUTE FUNCTION folders_carried();

-- A folder and a document beside one another never share a name, the
-- document's being its slug: the path to it would name them both. A folder
-- named, or moved, to where a document already answers is refused as a
-- name already taken is.
CREATE FUNCTION folders_path() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM content
    WHERE content.folder_id IS NOT DISTINCT FROM NEW.parent_id
      AND content.slug = NEW.name
  ) THEN
    RAISE EXCEPTION 'a document beside the folder is already at "%"', NEW.name
      USING ERRCODE = 'unique_violation', CONSTRAINT = 'folders_path_taken';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER folders_path
BEFORE INSERT OR UPDATE OF name, parent_id ON folders
FOR EACH ROW EXECUTE FUNCTION folders_path();

-- And a document written, renamed or filed to where a folder already
-- answers is refused the same way.
CREATE FUNCTION content_path() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM folders
    WHERE folders.parent_id IS NOT DISTINCT FROM NEW.folder_id
      AND folders.name = NEW.slug
  ) THEN
    RAISE EXCEPTION 'a folder beside the document is already at "%"', NEW.slug
      USING ERRCODE = 'unique_violation', CONSTRAINT = 'content_path_taken';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER content_path
BEFORE INSERT OR UPDATE OF slug, folder_id ON content
FOR EACH ROW EXECUTE FUNCTION content_path();
