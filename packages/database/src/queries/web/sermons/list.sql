SELECT slug, title, speaker, summary, image, video, date
FROM sermons
ORDER BY date DESC, created_at DESC
LIMIT :limit::int;
