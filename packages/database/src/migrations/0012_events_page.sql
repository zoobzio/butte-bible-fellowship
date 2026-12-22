-- The events page moves into the pages of the site, as the home page and
-- About Us did: it is a page of the tree the preset keeps, under the root
-- at `/events`, the address it has always had, and what it shows is a
-- list of blocks. It had no table: the site drew it from the events
-- themselves, under a title and a line that were the interface's words,
-- and are the page's own from here. The events stay where they are, and
-- the page names the dataset an app is built with of them.

-- The page as blocks: the header, the title and the description the page
-- opened with, over the calendar of the church's events. It is the
-- second page under the root, after About Us, and a menu of the site
-- lists it.
INSERT INTO pages (
  parent_id, slug, position, title, description, nav, status, kind, config,
  regions
)
SELECT
  root.id,
  'events',
  1,
  'Events',
  'Our gatherings at 2255 Pillsbury Road. Everyone is welcome.',
  true,
  'published',
  'stack',
  '{}',
  jsonb_build_object('main', jsonb_build_array(
    jsonb_build_object(
      'id', 'header',
      'type', 'header',
      'payload', jsonb_build_object(
        'title', 'Events',
        'description',
        'Our gatherings at 2255 Pillsbury Road. Everyone is welcome.'
      )
    ),
    jsonb_build_object(
      'id', 'calendar',
      'type', 'calendar',
      'payload', jsonb_build_object('dataset', 'events')
    )
  ))
FROM pages AS root
WHERE root.parent_id IS NULL;
