-- What a sermon passes through, and only the published reaches the site.
CREATE TYPE content_status AS ENUM ('draft', 'published', 'archived');

-- A sermon, preached on a day. It comes from the church's YouTube channel,
-- where its recording is public already: it is on the site from the moment
-- it is added, published until told otherwise.
CREATE TABLE sermons (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  speaker text,
  summary text,
  -- Markdown, as it was written.
  body text,
  image text,
  -- YouTube video id, not a URL.
  video text UNIQUE,
  date date NOT NULL,
  status content_status NOT NULL DEFAULT 'published',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- What the site reads: the published, the newest first.
CREATE INDEX sermons_published ON sermons (date DESC, created_at DESC)
  WHERE status = 'published';

-- A batch of the sermons is read from the one before it, by the day each
-- was preached and then its id, the latest first.
CREATE INDEX sermons_latest ON sermons (date DESC, id DESC);
