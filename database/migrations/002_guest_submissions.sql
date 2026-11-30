-- Guest articles: readers submit without an account, the admin approves before anything is public.
CREATE TABLE IF NOT EXISTS submissions (
  id            BIGSERIAL PRIMARY KEY,
  author_name   VARCHAR(80)  NOT NULL,
  author_email  VARCHAR(150) NOT NULL,
  title         VARCHAR(255) NOT NULL,
  excerpt       TEXT,
  content       TEXT         NOT NULL,
  locale        VARCHAR(5)   NOT NULL CHECK (locale IN ('vi','en')),
  status        VARCHAR(10)  NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','spam')),
  review_note   TEXT,
  post_id       INT          REFERENCES posts(id) ON DELETE SET NULL,
  visitor_hash  CHAR(64),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  reviewed_at   TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status, created_at DESC);

-- Byline for posts that came from a guest submission (author_id stays the approving admin).
ALTER TABLE posts ADD COLUMN IF NOT EXISTS guest_author_name VARCHAR(80);
