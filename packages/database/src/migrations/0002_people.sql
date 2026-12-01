-- The roles of the people, in the order the site lists them: the first
-- three serve the church, and a member belongs to it and holds no office,
-- which is what a person is until they are given another role.
CREATE TYPE person_role AS ENUM ('pastor', 'elder', 'staff', 'member');

-- The people: everyone the church keeps a row for, those who serve it and
-- those who belong to it alike, and a row's role says which it is. A name
-- is written in its two parts, so the people can be put in order by the
-- last of them, and the name in full is a column the database keeps in
-- step with them: what a card, a heading and the search read. A person
-- carries no status: whoever serves the church is on the site.
CREATE TABLE people (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  first_name text NOT NULL,
  last_name text NOT NULL,
  name text GENERATED ALWAYS AS (btrim(first_name || ' ' || last_name)) STORED,
  role person_role NOT NULL DEFAULT 'member',
  -- What they are called for what they do, as the site may say in place of
  -- their role.
  title text,
  summary text,
  -- Rich text, as the HTML tree (hast) the app renders.
  bio jsonb,
  photo text,
  email text,
  phone text,
  -- Where they live, a line of text to a line of the address, and the day
  -- they were born: neither is the site's to read.
  address text,
  birthday date,
  -- What the free text is looked for in: the name, the email, the phone,
  -- the title, the summary, the address and the bio, as one text.
  search text GENERATED ALWAYS AS (
    btrim(first_name || ' ' || last_name)
      || coalesce(' ' || email, '')
      || coalesce(' ' || phone, '')
      || coalesce(' ' || title, '')
      || coalesce(' ' || summary, '')
      || coalesce(' ' || address, '')
      || coalesce(' ' || hast_text(bio), '')
  ) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX people_search ON people USING gin (search gin_trgm_ops);

-- The order the people are listed in: by role, then by last name, then by
-- first.
CREATE INDEX people_order ON people (role, last_name, first_name);
