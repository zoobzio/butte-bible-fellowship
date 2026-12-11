-- About Us moves into the pages of the site, as the home page did: it is
-- a page of the tree the preset keeps, under the root at `/about-us`, the
-- address it has always had, and what it shows is a list of blocks. What
-- its table of one row held is carried over, the page is published, and
-- the table is dropped: the admin edits it as it edits any page.

-- Rich text as a document of HTML, which is how a block of prose holds
-- what is written: the function the home page's migration wrote the tree
-- of the old page out with, and dropped after, made again as it was.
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

-- The page as blocks, in the order the old layout drew it: the header,
-- the title and the description the page opened with, and what is
-- written. The title and the description are the page's own too, which
-- the browser and search engines show for it. The old layout drew the
-- contents of what is written beside it, which a block of prose does not:
-- the page stands without them. It is the first page under the root, and
-- a menu of the site lists it.
INSERT INTO pages (
  parent_id, slug, position, title, description, nav, status, kind, config,
  regions
)
SELECT
  root.id,
  'about-us',
  0,
  about.title,
  about.description,
  true,
  'published',
  'stack',
  '{}',
  jsonb_build_object('main', jsonb_build_array(
    jsonb_build_object(
      'id', 'header',
      'type', 'header',
      'payload', jsonb_strip_nulls(jsonb_build_object(
        'title', about.title,
        'description', about.description
      ))
    ),
    jsonb_build_object(
      'id', 'body',
      'type', 'prose',
      'payload', jsonb_build_object(
        'body', coalesce(hast_html(about.body), '')
      )
    )
  ))
FROM about, pages AS root
WHERE root.parent_id IS NULL;

DROP FUNCTION hast_html(jsonb);

DROP TABLE about;
