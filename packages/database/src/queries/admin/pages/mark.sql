-- The mark the pages stand at, as text: how many there are, and when the
-- last of them was written. Every write of a page stamps it, a page made
-- is one more and a page removed one fewer, so no write leaves the mark as
-- it was. A mark to hand back and be compared, and not one to read into:
-- the table is the preset's, and is given no trigger to count its writes.
SELECT count(*)::text || ':' || coalesce(extract(epoch FROM max(updated_at))::text, '') AS version
FROM pages;
