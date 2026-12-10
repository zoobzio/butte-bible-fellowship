-- Each web query of the sermons must filter to published rows; the events,
-- the content and the pages with a table of their own carry no status, and
-- are all read, as is how the site looks.
GRANT SELECT ON events, sermons, content, about, connect, appearance TO web;

-- A file of the content is read at its path, the names of the folders it
-- is filed under and last its own: the site walks the folders to find it,
-- and reads no more of one than its name and where it is.
GRANT SELECT (id, parent_id, name) ON folders TO web;

-- The pages of the site, the tree the preset keeps: the site reads the
-- ones that are on it, through the preset's queries of the published,
-- which leave out a draft and every page under one.
GRANT SELECT ON pages TO web;

-- Of the people, the site reads what it shows of those who serve the
-- church, and no more: where a person lives and the day they were born are
-- columns it may not read, whoever they are.
-- Its query filters to the staff; the members are not the site's to list.
GRANT SELECT (id, first_name, last_name, name, role, title, summary, bio, photo, email, phone)
  ON people TO web;
