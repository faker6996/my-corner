-- Link translations of the same article (one post per locale, same translation_key).
ALTER TABLE posts ADD COLUMN IF NOT EXISTS translation_key UUID;
CREATE INDEX IF NOT EXISTS idx_posts_translation_key ON posts(translation_key) WHERE translation_key IS NOT NULL;
