-- my-corner v2 schema
-- Idempotent: safe to run on an empty database and safe to re-run.
-- Never drops tables. Future changes go in database/migrations/NNN_*.sql.

-- ---------------------------------------------------------------------------
-- Shared trigger: keep updated_at fresh
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- Auth
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  email          VARCHAR(150) NOT NULL UNIQUE,
  password_hash  VARCHAR(100) NOT NULL,
  name           VARCHAR(100) NOT NULL,
  role           VARCHAR(20)  NOT NULL DEFAULT 'admin' CHECK (role IN ('admin')),
  is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
  last_login_at  TIMESTAMPTZ,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          BIGSERIAL PRIMARY KEY,
  user_id     INT         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  CHAR(64)    NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id          BIGSERIAL PRIMARY KEY,
  user_id     INT         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  CHAR(64)    NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- Blog
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(100) NOT NULL,
  slug         VARCHAR(120) NOT NULL UNIQUE,
  description  TEXT,
  sort_order   INT          NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tags (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(60)  NOT NULL,
  slug        VARCHAR(80)  NOT NULL UNIQUE,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS posts (
  id               SERIAL PRIMARY KEY,
  title            VARCHAR(255) NOT NULL,
  slug             VARCHAR(255) NOT NULL UNIQUE,
  excerpt          TEXT,
  content          TEXT         NOT NULL DEFAULT '',
  cover_image_url  TEXT,
  locale           VARCHAR(5)   NOT NULL DEFAULT 'vi' CHECK (locale IN ('vi','en')),
  category_id      INT          REFERENCES categories(id) ON DELETE SET NULL,
  author_id        INT          REFERENCES users(id) ON DELETE SET NULL,
  status           VARCHAR(20)  NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','scheduled')),
  is_featured      BOOLEAN      NOT NULL DEFAULT FALSE,
  allow_comments   BOOLEAN      NOT NULL DEFAULT TRUE,
  reading_minutes  INT          NOT NULL DEFAULT 1,
  view_count       INT          NOT NULL DEFAULT 0,
  like_count       INT          NOT NULL DEFAULT 0,
  comment_count    INT          NOT NULL DEFAULT 0,
  share_count      INT          NOT NULL DEFAULT 0,
  seo_title        VARCHAR(255),
  seo_description  TEXT,
  published_at     TIMESTAMPTZ,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  deleted_at       TIMESTAMPTZ,
  translation_key  UUID          -- same value on every translation of one article
);
CREATE INDEX IF NOT EXISTS idx_posts_public   ON posts(status, published_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_posts_category ON posts(category_id);

CREATE TABLE IF NOT EXISTS post_tags (
  post_id  INT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  tag_id   INT NOT NULL REFERENCES tags(id)  ON DELETE CASCADE,
  PRIMARY KEY (post_id, tag_id)
);
CREATE INDEX IF NOT EXISTS idx_post_tags_tag ON post_tags(tag_id);

CREATE TABLE IF NOT EXISTS comments (
  id            BIGSERIAL PRIMARY KEY,
  post_id       INT          NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  parent_id     BIGINT       REFERENCES comments(id) ON DELETE CASCADE,
  author_name   VARCHAR(80)  NOT NULL,
  author_email  VARCHAR(150),
  content       TEXT         NOT NULL,
  status        VARCHAR(10)  NOT NULL DEFAULT 'visible' CHECK (status IN ('visible','hidden','spam')),
  visitor_hash  CHAR(64),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id, created_at);

CREATE TABLE IF NOT EXISTS post_likes (
  post_id       INT         NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  visitor_hash  CHAR(64)    NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, visitor_hash)
);

CREATE TABLE IF NOT EXISTS post_shares (
  id          BIGSERIAL PRIMARY KEY,
  post_id     INT         NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  platform    VARCHAR(20) NOT NULL CHECK (platform IN ('facebook','x','linkedin','copy')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- Portfolio content
-- ---------------------------------------------------------------------------
-- locale '*' = shared across languages (e.g. contact links)
CREATE TABLE IF NOT EXISTS site_settings (
  key         VARCHAR(50)  NOT NULL,
  locale      VARCHAR(5)   NOT NULL,
  value       JSONB        NOT NULL,
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  PRIMARY KEY (key, locale)
);

-- Curated projects. repo_full_name links to GitHub data when the repo is public.
CREATE TABLE IF NOT EXISTS projects (
  id              SERIAL PRIMARY KEY,
  repo_full_name  VARCHAR(200) UNIQUE,
  title           VARCHAR(200) NOT NULL,
  description_vi  TEXT,
  description_en  TEXT,
  kind            VARCHAR(20)  NOT NULL DEFAULT 'project' CHECK (kind IN ('project','library','tool')),
  cover_url       TEXT,
  repo_url        TEXT,
  demo_url        TEXT,
  docs_url        TEXT,
  npm_package     VARCHAR(200),
  tech            TEXT[]       NOT NULL DEFAULT '{}',
  is_featured     BOOLEAN      NOT NULL DEFAULT TRUE,
  sort_order      INT          NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- GitHub repos hidden from the public "all repositories" list
CREATE TABLE IF NOT EXISTS hidden_repos (
  repo_full_name  VARCHAR(200) PRIMARY KEY,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS doc_links (
  id              SERIAL PRIMARY KEY,
  title           VARCHAR(200) NOT NULL,
  description_vi  TEXT,
  description_en  TEXT,
  url             TEXT         NOT NULL,
  npm_package     VARCHAR(200),
  sort_order      INT          NOT NULL DEFAULT 0,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id            BIGSERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL,
  subject       VARCHAR(200),
  message       TEXT         NOT NULL,
  status        VARCHAR(10)  NOT NULL DEFAULT 'new' CHECK (status IN ('new','read','archived','spam')),
  visitor_hash  CHAR(64),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS media (
  id          BIGSERIAL PRIMARY KEY,
  path        TEXT         NOT NULL,
  mime        VARCHAR(100) NOT NULL,
  size_bytes  INT          NOT NULL,
  width       INT,
  height      INT,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['users','categories','posts','projects','doc_links'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%1$s_updated_at ON %1$s', t);
    EXECUTE format('CREATE TRIGGER trg_%1$s_updated_at BEFORE UPDATE ON %1$s FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t);
  END LOOP;
END$$;

-- ---------------------------------------------------------------------------
-- Seed data (facts only; personal profile is entered through /admin)
-- Admin account: npm run admin:create
-- ---------------------------------------------------------------------------
INSERT INTO categories (name, slug, description, sort_order) VALUES
  ('Lập trình',  'lap-trinh',  'Kỹ thuật, công cụ và cách làm', 1),
  ('Mã nguồn mở', 'ma-nguon-mo', 'Thư viện và dự án mở',          2),
  ('Ghi chép',   'ghi-chep',   'Kinh nghiệm và suy nghĩ',        3)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO tags (name, slug) VALUES
  ('TypeScript', 'typescript'), ('React', 'react'), ('Next.js', 'nextjs'),
  ('Rust', 'rust'), ('Node.js', 'nodejs'), ('PostgreSQL', 'postgresql'),
  ('Docker', 'docker'), ('Underverse UI', 'underverse-ui')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO projects (title, kind, description_vi, description_en, docs_url, npm_package, tech, sort_order)
SELECT 'Underverse UI', 'library',
       'Thư viện React component mã nguồn mở (MIT): hơn 60 component có TypeScript, i18n và dark mode.',
       'Open-source React component library (MIT): 60+ typed components with i18n and dark mode.',
       'https://underverse.infiniq.com.vn', '@underverse-ui/underverse',
       ARRAY['React','TypeScript','Tailwind CSS'], 0
WHERE NOT EXISTS (SELECT 1 FROM projects WHERE npm_package = '@underverse-ui/underverse');

INSERT INTO doc_links (title, description_vi, description_en, url, npm_package, sort_order)
SELECT 'Underverse UI',
       'Tài liệu, ví dụ và API của toàn bộ component.',
       'Docs, examples and API for every component.',
       'https://underverse.infiniq.com.vn', '@underverse-ui/underverse', 0
WHERE NOT EXISTS (SELECT 1 FROM doc_links WHERE url = 'https://underverse.infiniq.com.vn');
