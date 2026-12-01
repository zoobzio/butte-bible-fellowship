-- The first admin: invited by their email, and bound to Google the first
-- time they sign in.
INSERT INTO users (email) VALUES ('alex@zoobz.io')
ON CONFLICT (lower(email)) DO NOTHING;

INSERT INTO user_roles (user_id, role)
SELECT id, 'admin' FROM users WHERE lower(email) = 'alex@zoobz.io'
ON CONFLICT DO NOTHING;
