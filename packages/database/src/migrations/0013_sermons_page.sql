-- The sermons page moves into the pages of the site, as the events page
-- did: it is a page of the tree the preset keeps, under the root at
-- `/sermons`, the address it has always had, and what it shows is a list
-- of blocks. It had no table: the site drew it from the sermons
-- themselves, under a title and a line that were the interface's words,
-- and are the page's own from here. The sermons stay where they are, and
-- the page names the dataset an app is built with of them.

-- The page as blocks: the header, the title and the description the page
-- opened with, over the sermons, the latest first. It is the third page
-- under the root, after the events page, and a menu of the site lists it.
INSERT INTO pages (
  parent_id, slug, position, title, description, nav, status, kind, config,
  regions
)
SELECT
  root.id,
  'sermons',
  2,
  'Sermons',
  'The latest messages from our Sunday worship services.',
  true,
  'published',
  'stack',
  '{}',
  jsonb_build_object('main', jsonb_build_array(
    jsonb_build_object(
      'id', 'header',
      'type', 'header',
      'payload', jsonb_build_object(
        'title', 'Sermons',
        'description',
        'The latest messages from our Sunday worship services.'
      )
    ),
    jsonb_build_object(
      'id', 'timeline',
      'type', 'timeline',
      'payload', jsonb_build_object('dataset', 'sermons')
    )
  ))
FROM pages AS root
WHERE root.parent_id IS NULL;
