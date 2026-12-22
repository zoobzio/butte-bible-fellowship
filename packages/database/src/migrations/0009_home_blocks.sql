-- The home page moves into the pages of the site: it is the root of the
-- tree the preset keeps, and what it shows is a list of blocks there, as
-- every page's is. What its table of one row held is carried over, the
-- page is published, and the table is dropped: the root is the home page
-- from here on, and the admin edits it as it edits any page.

-- Rich text as a document of HTML, which is how a block of prose holds
-- what is written: the tree the old page kept, written out. An element's
-- attributes are named as hast names them, so `className` is `class` and
-- `dataDirective` is `data-directive`; a list is its values, spaced; one
-- that is true is its name alone, and one that is false or null is left
-- out.
CREATE FUNCTION hast_html(node jsonb) RETURNS text
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  inner_html text := '';
  attributes text := '';
  child jsonb;
  name text;
  held jsonb;
  written text;
BEGIN
  IF node ->> 'type' = 'text' THEN
    RETURN replace(replace(replace(
      node ->> 'value', '&', '&amp;'), '<', '&lt;'), '>', '&gt;');
  END IF;

  FOR child IN
    SELECT value FROM jsonb_array_elements(coalesce(node -> 'children', '[]'))
  LOOP
    inner_html := inner_html || hast_html(child);
  END LOOP;

  IF node ->> 'type' <> 'element' THEN
    RETURN inner_html;
  END IF;

  FOR name, held IN
    SELECT key, value FROM jsonb_each(coalesce(node -> 'properties', '{}'))
  LOOP
    CONTINUE WHEN jsonb_typeof(held) = 'null' OR held = 'false'::jsonb;
    name := CASE
      WHEN name = 'className' THEN 'class'
      WHEN name = 'htmlFor' THEN 'for'
      WHEN name ~ '^(data|aria)[A-Z]'
        THEN lower(regexp_replace(name, '([A-Z])', '-\1', 'g'))
      ELSE lower(name)
    END;
    IF held = 'true'::jsonb THEN
      attributes := attributes || ' ' || name;
      CONTINUE;
    END IF;
    written := CASE jsonb_typeof(held)
      WHEN 'array' THEN (
        SELECT coalesce(string_agg(item, ' '), '')
        FROM jsonb_array_elements_text(held) AS items (item)
      )
      ELSE held #>> '{}'
    END;
    attributes := attributes || ' ' || name || '="' || replace(replace(
      written, '&', '&amp;'), '"', '&quot;') || '"';
  END LOOP;

  IF node ->> 'tagName' IN ('br', 'hr', 'img') THEN
    RETURN '<' || (node ->> 'tagName') || attributes || '>';
  END IF;
  RETURN '<' || (node ->> 'tagName') || attributes || '>'
    || inner_html || '</' || (node ->> 'tagName') || '>';
END;
$$;

-- The page as blocks, in the order the old layout drew it: the hero, what
-- is written, the events of the week to come, and the latest sermons. The
-- hero's words are rich text, a document of HTML as a block of prose
-- holds one: its heading, which was one line with its highlight between
-- two pairs of asterisks, is an `h1` with the highlight an `em`, over its
-- description, a `p`. A hero with no picture showed the site's own, which
-- it now names. The headings and the links of the two lists were the
-- interface's words, and are the page's own from here.
UPDATE pages
SET
  title = home.title,
  description = home.description,
  kind = 'stack',
  config = '{}',
  regions = jsonb_build_object('main', jsonb_build_array(
    jsonb_build_object(
      'id', 'hero',
      'type', 'hero',
      'payload', jsonb_build_object(
        'body', '<h1>' || regexp_replace(
          replace(home.hero_heading, '&', '&amp;'),
          '\*\*(.+?)\*\*', '<em>\1</em>'
        ) || '</h1><p>' || replace(home.hero_description, '&', '&amp;')
          || '</p>',
        'image', jsonb_build_object(
          'src', coalesce(home.hero_image, '/images/church.jpg'),
          'alt', ''
        ),
        'action', jsonb_build_object(
          'label', home.hero_action,
          'to', home.hero_link
        )
      )
    ),
    jsonb_build_object(
      'id', 'welcome',
      'type', 'prose',
      'payload', jsonb_build_object(
        'body', coalesce(hast_html(home.body), '')
      )
    ),
    jsonb_build_object(
      'id', 'week',
      'type', 'events',
      'payload', jsonb_build_object(
        'heading', 'Happening this week',
        'days', 7,
        'action', jsonb_build_object('label', 'All events', 'to', '/events')
      )
    ),
    jsonb_build_object(
      'id', 'sermons',
      'type', 'sermons',
      'payload', jsonb_build_object(
        'heading', 'Recent sermons',
        'limit', 3,
        'action', jsonb_build_object(
          'label', 'See more sermons',
          'to', '/sermons'
        )
      )
    )
  )),
  status = 'published',
  revision = revision + 1,
  updated_at = now()
FROM home
WHERE pages.parent_id IS NULL;

DROP FUNCTION hast_html(jsonb);

DROP TABLE home;
