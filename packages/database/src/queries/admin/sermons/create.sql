INSERT INTO sermons (slug, title, speaker, summary, body, image, video, date)
VALUES (:slug, :title, :speaker, :summary, :body, :image, :video, :date::date)
RETURNING id, slug, created_at;
