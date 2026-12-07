-- Identity columns need no sequence grant.
GRANT SELECT, INSERT, UPDATE, DELETE ON people, events, sermons, content, folders TO admin;

-- What the preset brings: the users, how each signs in and what each may
-- do, the saved views of the admin's lists, and the pages of the site, a
-- tree the admin keeps. What a user may do is read gathered, through
-- `user_access`.
GRANT SELECT, INSERT, UPDATE, DELETE
  ON users, identities, roles, user_roles, role_scopes, user_scopes, views, pages TO admin;
GRANT SELECT ON user_access TO admin;

-- A page with a table of its own is one row, made with the table: it is
-- read and changed, and neither added nor removed.
GRANT SELECT, UPDATE ON home, about, connect TO admin;

-- How the site looks is one row too, made with its table.
GRANT SELECT, UPDATE ON appearance TO admin;

-- The count of a list's writes is read beside the list, and kept by the
-- triggers of the tables it is of, which run as whoever wrote.
GRANT SELECT, UPDATE ON changes TO admin;
