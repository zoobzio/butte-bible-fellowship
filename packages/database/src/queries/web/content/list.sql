-- The pages of the site written in the admin: the articles, and no file.
SELECT slug
FROM content
WHERE mime = 'application/vnd.bbf.article+json'
ORDER BY slug;
