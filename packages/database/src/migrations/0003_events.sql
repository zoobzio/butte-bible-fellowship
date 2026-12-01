CREATE TYPE event_day AS ENUM (
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday'
);

-- The day of the week a date falls on.
CREATE FUNCTION event_day_of(held date) RETURNS event_day
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
AS $$
  SELECT (enum_range(NULL::event_day))[extract(dow FROM held)::int + 1]
$$;

-- An event, as its form writes it. It is held on a date, and a recurring
-- one every week on that date's day of the week: the day is the date's
-- own, so it is kept nowhere else. An event carries no status: whatever is
-- written is on the site.
CREATE TABLE events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  summary text,
  -- Rich text, the tree the admin's editor writes, as a person's bio is.
  body jsonb,
  image text,
  date date NOT NULL,
  recurring boolean NOT NULL DEFAULT false,
  -- The weeks of the month a recurring event is held in. Null is every
  -- week.
  weeks int2[],
  start_time time NOT NULL,
  end_time time,
  -- What the admin's free text is looked for in: the title, the slug, the
  -- summary and what is written about it, as one text.
  search text GENERATED ALWAYS AS (
    title
      || ' ' || slug
      || coalesce(' ' || summary, '')
      || coalesce(' ' || hast_text(body), '')
  ) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT events_weeks_recur CHECK (weeks IS NULL OR recurring),
  CONSTRAINT events_weeks_range CHECK (weeks IS NULL OR weeks <@ ARRAY[1, 2, 3, 4, 5]::int2[]),
  CONSTRAINT events_end_after_start CHECK (end_time IS NULL OR end_time > start_time)
);

-- What the site reads: the recurring events by day and start, and the
-- one-offs by date.
CREATE INDEX events_held ON events (recurring, date, start_time);

CREATE INDEX events_search ON events USING gin (search gin_trgm_ops);
