-- The roles of the admin, and the scopes each grants: the roles and the
-- scopes of `@bbf/patents`. The seed owns the mapping, so running it again
-- restores it. An editor has every scope an admin has but those over who
-- may sign in, and what each of them may do.
INSERT INTO roles (name, description) VALUES
  ('admin', 'Full control of the admin'),
  ('editor', 'Edit the site''s records, but not who may sign in')
ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description;

DELETE FROM role_scopes WHERE role IN ('admin', 'editor');

INSERT INTO role_scopes (role, scope)
SELECT role, scope
FROM (VALUES ('admin'), ('editor')) AS roles (role)
CROSS JOIN (VALUES
  ('content:read'), ('content:write'),
  ('events:read'), ('events:write'),
  ('pages:read'), ('pages:write'),
  ('people:read'), ('people:write'),
  ('sermons:read'), ('sermons:write'),
  ('settings:read'), ('settings:write'),
  ('site:read'), ('site:write'),
  ('views:read'), ('views:write')
) AS scopes (scope);

INSERT INTO role_scopes (role, scope) VALUES
  ('admin', 'users:read'), ('admin', 'users:write'),
  ('admin', 'roles:read'), ('admin', 'roles:write');
