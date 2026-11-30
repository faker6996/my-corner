# my-corner

Personal site of Trần Văn Bách: portfolio, blog and docs hub, with an admin area for writing posts and editing site content.

**Live (dev):** https://bachtv.aistudio.com.vn

## Stack

- Next.js 16 (App Router, standalone output), React 19, TypeScript, Tailwind CSS 4
- [@underverse-ui/underverse](https://underverse.infiniq.com.vn) components; UEditor for writing posts
- PostgreSQL (`pg`), optional Redis (cache fallback, rate limiting, view de-duplication)
- next-intl (vi default, en), zod validation, JWT access token + rotating refresh token

## Run locally

```bash
cp .env.example .env          # fill DATABASE_URL, JWT_SECRET, …
npm install
npm run db:migrate            # applies database/schema.sql (idempotent) + database/migrations/*
npm run admin:create -- --email you@example.com --name "Your Name"   # prints a password once
npm run dev                   # http://localhost:3000
```

`npm run check` runs the type checker and ESLint. `npm run build` needs no database.

## Project layout

```
app/[locale]/(site)/     public pages: home, projects, blog, docs, about, contact
app/[locale]/(auth)/     login, forgot / reset password
app/[locale]/admin/      admin area (guarded in layout + every /api/admin route)
app/api/                 route handlers → lib/modules/*/applications → repositories
components/site|blog|admin|ui
lib/core/                env, db, redis, cache tags, mail, logger
lib/http/                route wrapper, typed errors, request parsing, rate limit
lib/auth/                tokens, cookies, session guards
lib/content/             HTML sanitising, syntax highlighting, TOC, excerpts
lib/integrations/        GitHub and npm APIs
lib/modules/<module>/    applications (business logic) + repositories (SQL) + schemas (zod)
messages/{vi,en}.json    UI strings
database/schema.sql      full schema; new changes go in database/migrations/NNN_name.sql
```

API responses are `{ data }` on success and `{ error: { code, message, details? } }` with a real HTTP status on failure.

Public pages render per request and read through `unstable_cache` with tags; admin writes call `invalidate(...)` so changes show immediately.

## Content

Everything personal is edited in **/admin → Site content** (profile, bio, skills, experience, contact links, avatar, CV). Empty fields hide their section; nothing is invented in code. Projects come from GitHub (`GITHUB_USERNAME`) and can be curated in **/admin → Projects**.

## Deploy (ai_dev)

- Container `my-corner` on `127.0.0.1:3006`, attached to the `network_default` Docker network to reach the shared Postgres (`inf_vn_db`, database `my_corner`) and Redis (`redis`, keys prefixed `my-corner:`).
- Host nginx (`/etc/nginx/sites-available/bachtv.aistudio.com.vn`, listen 8083) proxies the domain to port 3006.
- Uploads live in `/mnt/inf_storage/bachtv/my-corner/uploads` on the host (owned by uid 1001).

Jenkins: see the header of `Jenkinsfile` (secret file credential `my-corner-env-dev` = contents of `.env.prod`). Manual deploy:

```bash
rsync -az --exclude node_modules --exclude .next --exclude .git ./ ai_dev:apps/my-corner/
ssh ai_dev 'cd ~/apps/my-corner && docker compose -f docker-compose.prod.yml up -d --build \
  && docker exec my-corner node scripts/db-migrate.mjs'
```
