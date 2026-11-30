# my-corner v2 — Kế hoạch rebuild

> Trạng thái: **ĐÃ TRIỂN KHAI (dev)** — https://bachtv.aistudio.com.vn · Branch: `rebuild/v2`
> Ngày lập: 2026-11-30

## Quyết định đã chốt (30/11/2026)

| Câu hỏi | Quyết định |
|---|---|
| Q1 Thông tin cá nhân | Nhập qua /admin → Nội dung trang. Code không chứa dữ liệu bịa; ô trống thì phần đó ẩn |
| Q2 Editor | UEditor (underverse), lưu HTML; sanitize khi lưu và khi render, highlight.js phía server |
| Q3 Xoá code | Xoá toàn bộ nhóm a–e, bỏ cả SSO. Admin đăng nhập bằng email + mật khẩu |
| Q4 Ngôn ngữ | vi (mặc định) + en; mỗi bài một ngôn ngữ (`posts.locale`) |
| Q5 Thiết kế | A — Editorial Engineer |
| Q6 Bình luận | Khách vãng lai, hiện ngay; honeypot + rate limit; >2 link tự vào spam |
| Q7 Dự án | Underverse UI seed sẵn (thư viện); repo khác chọn trong /admin → Dự án |

**Khác với plan ban đầu:** dùng database mới `my_corner` (role riêng) trên Postgres dùng chung `inf_vn_db` thay vì migrate DB cũ (không tồn tại DB cũ của my-corner); `database/schema.sql` thay `create_table.sql`; bảng `featured_projects` đổi tên thành `projects` + `hidden_repos`.

**Còn mở:** SMTP chưa cấu hình (form liên hệ vẫn lưu DB, chưa gửi mail; quên mật khẩu chưa gửi được); Jenkins job + credential cần tạo trên UI; Lighthouse chưa đo.

---

## 0. Kết quả khảo sát (Phase 0)

### 0.1 Hiện trạng build
| Lệnh | Kết quả |
|---|---|
| `npm run lint` | ✅ 0 error, 16 warning (toàn `eslint-disable` thừa) |
| `npm run build` | ❌ **FAIL**: `lib/i18n/manifest.ts` import `i18n/locales/logs/*.json` nhưng thư mục `logs` không tồn tại |

### 0.2 Những gì đang có
- **Next.js 16 / React 19 / Tailwind v4 / underverse 2.2.x / next-intl** (4 locale: en, vi, ko, ja).
- **DB** (`database/create_table.sql`, 23 bảng): users + 9 bảng RBAC, blog (categories, tags, posts, post_tags, comments, post_likes, post_shares), advertisements, system_logs, các bảng token.
- **Backend pattern** `route.ts → *_app.ts → *_repo.ts → model`: sạch, dùng tiếp.
- **Frontend**: layout kiểu dashboard (Sidebar + TopHeader + RightPanel). Trang `/` redirect sang `/dashboard`. Không có trang giới thiệu bản thân.

### 0.3 Vấn đề phát hiện
| # | Vấn đề | Mức độ |
|---|---|---|
| 1 | Build fail (thiếu locale `logs`) | Chặn deploy |
| 2 | `PostDetailContainer` render `post.content` bằng `dangerouslySetInnerHTML` **không sanitize** → XSS | Cao |
| 3 | `POST /api/admin/sql-query` chạy **SQL thô** cho ADMIN → token bị lộ là mất toàn bộ DB | Cao |
| 4 | Trang blog là client component, fetch dữ liệu sau khi tải → bot thấy HTML rỗng, SEO yếu dù đã có `generateMetadata` | Trung bình |
| 5 | `withRateLimit` đang bị comment trong `middleware.ts` | Trung bình |
| 6 | Middleware chặn `/admin` bằng regex không có locale (`/vi/admin` có thể lọt qua tầng middleware, chỉ còn API chặn) | Trung bình, cần xác minh |
| 7 | Socket.io provider bọc toàn app nhưng site cá nhân không cần realtime | Thấp (tốn bundle) |
| 8 | Nhiều code thừa cho site cá nhân: RBAC 9 bảng, invite/activate user, ads, SQL editor, notifications | Bảo trì |

### 0.4 Nội dung thật (đã đọc GitHub + docs)
- **GitHub `faker6996`**: 26 repo public, bio "I am dev", **không có pinned repo**, hầu hết repo **không có description**. Ngôn ngữ: TypeScript, Rust, C#, Python, C++.
  - Ứng viên "featured": `document-preview` (TS, MIT), `record-screen` (Rust, MIT), `md_extension` (TS, MIT), `ziply` (Rust, MIT), `remote_app` (Rust), `homebrew-tap` (Ruby), `my-corner`, `next-base`, `dotnet_base`, `rust_base`.
  - ⚠️ Repo của **Underverse UI không có trong danh sách public**, nên phần thư viện sẽ lấy từ npm registry + link docs.
  - ⚠️ Repo không có description, nên trang Projects sẽ trông nghèo. Admin cần nhập mô tả/ảnh override cho repo featured (đã có trong thiết kế bên dưới).
- **Underverse UI** (`underverse.infiniq.com.vn`): React component library, MIT, `@underverse-ui/underverse`, 63 component / 11 nhóm, hỗ trợ i18n en/vi/ko/ja. Site docs ghi lẫn version 2.0.23 và 2.2.1.

---

## 1. Kiến trúc mục tiêu

```
┌───────────── Public (SSR/ISR, SEO) ─────────────┐   ┌──── Admin (/[locale]/admin, client) ────┐
│ /  /about  /projects  /blog  /blog/[slug]        │   │ dashboard · posts · categories · tags   │
│ /blog/category/[slug]  /blog/tag/[slug]  /docs   │   │ comments · messages · projects · docs   │
│ /contact  /rss.xml  /sitemap.xml  /robots.txt    │   │ site-settings (hero/about/skills/CV)    │
└──────────────┬───────────────────────────────────┘   └───────────────┬─────────────────────────┘
               │ gọi thẳng *_app.ts (Server Components)                │ fetch /api/*
               ▼                                                        ▼
        lib/modules/*/applications  ──►  repositories  ──►  PostgreSQL
               │                                   └──► Redis (cache GitHub/npm, rate limit)
               └──► lib/integrations/github.ts, npm.ts (fetch + revalidate 3600)
```

**Quyết định chính**
- Trang public là **Server Components**, gọi thẳng lớp `*_app.ts`, không đi vòng qua HTTP `/api`. Dùng `revalidate` + `revalidateTag` khi admin sửa nội dung. Client component chỉ dùng cho phần tương tác (like, comment, filter, theme toggle).
- `/api/*` giữ cho admin và các hành động công khai (like, share, comment, contact).
- Tách hai layout: **SiteLayout** (header + footer kiểu portfolio) và **AdminLayout** (sidebar). Bỏ `ConditionalLayout`.
- Validate bằng **zod** (thêm dependency) ở tất cả API ghi dữ liệu.

---

## 2. Sitemap & nội dung từng trang

| Route | Nội dung | Render |
|---|---|---|
| `/` | Hero (tên, tagline, 2 CTA) · Giới thiệu 3 dòng · "Đang làm gì" · Featured projects (3–6) · Underverse UI spotlight (npm version, số component, link docs) · 3 bài mới · CTA liên hệ | ISR 1h |
| `/about` | Bio dài · Timeline kinh nghiệm · Kỹ năng theo nhóm · Nút tải CV | ISR |
| `/projects` | Featured (card lớn có cover) · Tất cả repo GitHub (lọc ngôn ngữ/topic, tìm kiếm, sắp xếp stars/updated) · Section "Thư viện mã nguồn mở" | ISR 1h |
| `/blog` | Bài pinned · danh sách phân trang · lọc category/tag · ô tìm kiếm | SSR + ISR |
| `/blog/[slug]` | Cover, meta, thời gian đọc · TOC dính bên phải · code highlight · like/share · comment · bài liên quan | ISR + on-demand |
| `/blog/category/[slug]`, `/blog/tag/[slug]` | Danh sách lọc | ISR |
| `/docs` | Grid các tài liệu (Underverse UI, …) do admin quản lý | ISR |
| `/contact` | Form (tên, email, nội dung) + social links | SSR |
| `/rss.xml`, `/sitemap.xml`, `/robots.txt`, `/opengraph-image` | SEO | Route handlers |
| `/admin/*` | Xem mục 4 | Client |
| `/login` | Chỉ login (bỏ register, giữ forgot/reset password) | Client |

Redirect cũ: `/category/[slug]` → `/blog/category/[slug]`, `/search` → `/blog?q=`, `/dashboard` → `/admin`.

---

## 3. Database: migration mới

File: `database/migrations/2026_12_v2.sql`. Chỉ **thêm**, không drop gì. Việc drop bảng thừa là bước riêng, chỉ làm khi bạn đồng ý (mục 7).

```sql
-- Nội dung trang (key/value JSONB, mỗi key có bản theo locale)
CREATE TABLE site_settings (
  key        VARCHAR(100) NOT NULL,      -- 'hero','about','skills','timeline','socials','cv'
  locale     VARCHAR(5)   NOT NULL DEFAULT 'vi',
  value      JSONB        NOT NULL,
  updated_at TIMESTAMPTZ  DEFAULT NOW(),
  PRIMARY KEY (key, locale)
);

-- Override/curate repo GitHub
CREATE TABLE featured_projects (
  id            SERIAL PRIMARY KEY,
  repo_full_name VARCHAR(200) UNIQUE NOT NULL,  -- 'faker6996/document-preview'
  title          VARCHAR(200),                   -- null → dùng tên repo
  description    TEXT,                           -- override khi repo không có mô tả
  cover_url      TEXT,
  demo_url       TEXT,
  docs_url       TEXT,
  npm_package    VARCHAR(200),                   -- có → hiện badge version/downloads
  kind           VARCHAR(20) DEFAULT 'project' CHECK (kind IN ('project','library','tool')),
  is_featured    BOOLEAN DEFAULT TRUE,
  is_hidden      BOOLEAN DEFAULT FALSE,          -- ẩn repo khỏi trang Projects
  sort_order     INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(), updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE doc_links (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL, description TEXT, url TEXT NOT NULL,
  icon_url TEXT, npm_package VARCHAR(200), sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(), updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE contact_messages (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL, email VARCHAR(150) NOT NULL, subject VARCHAR(200),
  message TEXT NOT NULL, ip_address INET, user_agent TEXT,
  status VARCHAR(20) DEFAULT 'new' CHECK (status IN ('new','read','archived','spam')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE media (               -- ảnh bài viết, cover, CV
  id BIGSERIAL PRIMARY KEY,
  path TEXT NOT NULL, mime VARCHAR(100), size_bytes INT, width INT, height INT,
  alt TEXT, uploaded_by INT, created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE posts ADD COLUMN IF NOT EXISTS content_format VARCHAR(10) DEFAULT 'html'
  CHECK (content_format IN ('html','markdown'));
ALTER TABLE posts ADD COLUMN IF NOT EXISTS og_image_url TEXT;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS locale VARCHAR(5) DEFAULT 'vi';
```

`content_format` giữ được bài HTML cũ, bài mới viết bằng Markdown (xem câu hỏi Q2).
Seed: `database/seeds/site_settings_seed.sql` với **placeholder** (không bịa thông tin).

---

## 4. API

Giữ: `auth/login|logout|me|refresh`, `forgot-password`, `reset-password`, `posts/*`, `categories/*`, `tags/*`, `health`, `profile/*`.

Thêm (đều theo pattern route → app → repo):

| Method & route | Quyền | Ghi chú |
|---|---|---|
| `GET/PUT /api/admin/site-settings/[key]` | admin | `revalidateTag('site')` |
| `GET/POST/PUT/DELETE /api/admin/projects` | admin | CRUD featured_projects |
| `GET /api/admin/github/repos` | admin | Danh sách repo để chọn featured |
| `GET/POST/PUT/DELETE /api/admin/doc-links` | admin | |
| `GET/PATCH/DELETE /api/admin/messages` | admin | |
| `PATCH /api/admin/comments/[id]` | admin | duyệt/ẩn/spam |
| `GET /api/admin/stats` | admin | số liệu dashboard |
| `POST /api/admin/media` | admin | upload (sharp resize → webp), giới hạn mime/size |
| `POST /api/contact` | public | zod + honeypot + rate limit 3 lần/10 phút/IP + nodemailer |
| `POST /api/posts/[id]/comments` | public | thêm rate limit + sanitize; tùy chọn chờ duyệt |
| `POST /api/posts/[id]/view` | public | đếm view, khử trùng lặp theo IP qua Redis |

**Integrations** (`lib/integrations/`):
- `github.ts`: `GET /users/faker6996/repos?per_page=100`. Dùng `GITHUB_TOKEN` nếu có. `fetch(..., { next: { revalidate: 3600, tags: ['github'] } })`. Lỗi hoặc rate limit thì trả về bản cache gần nhất trong Redis.
- `npm.ts`: `registry.npmjs.org/<pkg>/latest` + `api.npmjs.org/downloads/point/last-month/<pkg>`.

---

## 5. Thiết kế

### 5.1 Ba hướng đề xuất
| | A. **Editorial Engineer** (khuyến nghị) | B. Terminal / Hacker | C. Minimal SaaS (Vercel/Linear) |
|---|---|---|---|
| Mood | Như một tạp chí kỹ thuật: chữ lớn, nhiều khoảng trắng, tự tin | Nền đen, mono, prompt `$`, con trỏ nhấp nháy | Xám-đen, card viền mảnh, grid chấm |
| Màu | Nền giấy `#F6F4EF` / mực `#141414`; dark: `#0E0E0C` / `#ECE9E2`; **một** accent cam tín hiệu `#FF5B1F` | Đen `#0A0A0A` + xanh lục phosphor | Trung tính + xanh dương |
| Font | Display: **Instrument Serif**; body: **Geist Sans**; code: **Geist Mono** | JetBrains Mono toàn trang | Geist Sans |
| Ưu | Khác biệt, hợp blog dài, đọc thoải mái, không giống template | Cá tính, hợp dev | An toàn, dễ làm |
| Nhược | Cần chăm chút typography | Đọc bài dài mệt, dễ thành sáo rỗng | Dễ bị "giống mọi portfolio khác" |

**Chọn A**, vì trang có cả blog dài lẫn portfolio. Hướng A đọc tốt và vẫn có cá tính, Geist Mono giữ được chất dev ở code, số liệu và label.

### 5.2 Design system (Tailwind v4 `@theme` trong `app/globals.css`)
- Tokens: `--color-bg, --color-fg, --color-muted, --color-line, --color-accent, --color-surface` (light/dark qua `[data-theme]`, đồng bộ ThemeToggle của underverse).
- Type scale: 14 / 16 / 18 / 22 / 30 / 44 / 64 / 88 (hero). Body bài viết 18px, line-height 1.7, `max-w-[68ch]`.
- Spacing nền 4px. Section cách nhau 128px desktop / 80px mobile. Grid 12 cột, max-width 1200px.
- Radius nhỏ (4–6px), viền 1px `--color-line`, **không** glow, **không** gradient tím, **không** emoji làm icon (dùng lucide).
- Motion: hero chữ hiện lần lượt (CSS `@keyframes`, 600ms), card nâng 2px + đổi màu viền khi hover, View Transitions API cho chuyển trang. Tất cả tắt khi `prefers-reduced-motion`.
- Chi tiết "ký tên": số thứ tự section dạng mono (`01 — Projects`), con trỏ accent ở cuối tagline hero, contribution graph GitHub vẽ bằng SVG ở trang About.

### 5.3 Dùng underverse
Button, Badge, Card, Input, Textarea, Tabs, Pagination, DataTable (admin), Modal, Toast, Sheet (menu mobile), ThemeToggle, LanguageSwitcher, SmartImage, ImageUpload, FileUpload, UEditor (nếu chọn ở Q2), Timeline (About). Component cần tự viết: Hero, SectionHeading, ProjectCard, RepoRow, PostCard v2, TOC, CodeBlock, Footer.

---

## 6. Cấu trúc thư mục mới (rút gọn)

```
app/[locale]/
  (site)/layout.tsx            ← SiteHeader + SiteFooter
  (site)/page.tsx              ← Home
  (site)/about|projects|docs|contact/page.tsx
  (site)/blog/page.tsx, [slug]/page.tsx, category/[slug], tag/[slug]
  (auth)/login|forgot-password|reset-password/page.tsx
  admin/layout.tsx             ← AdminShell (sidebar), guard phía server
  admin/page.tsx, posts/…, categories, tags, comments, messages, projects, docs, settings
app/rss.xml/route.ts, sitemap.ts, robots.ts, [locale]/opengraph-image.tsx
components/site/*  components/blog/*  components/admin/*  components/ui/* (wrapper riêng)
lib/integrations/{github,npm}.ts
lib/content/{render-markdown,sanitize,toc,reading-time}.ts
lib/modules/{site_settings,projects,doc_links,contact,media,stats}/…
```

---

## 7. Danh sách giữ / sửa / xoá

### Giữ nguyên
`lib/db.ts`, `lib/modules/common/*`, modules `posts|categories|tags|comments` (sửa nhẹ), `lib/utils/{jwt,jwt-edge,hash,cookies,redis,response,withApiHandler,send-mail,email,logger}`, auth login/refresh/logout/me, forgot/reset password, Dockerfile, Jenkinsfile, deploy.sh, docker-compose.

### Sửa
| File | Thay đổi |
|---|---|
| `middleware.ts` | Guard admin theo `/{locale}/admin`, bật lại rate limit, bỏ `console.log` |
| `lib/i18n/manifest.ts` | Bỏ `logs` và các namespace không dùng, thêm `site`, `blog`, `admin` |
| `components/blog/*` | Viết lại thành Server Component, sanitize HTML |
| `components/admin/posts/*` | Editor mới, SEO fields, upload ảnh, preview |
| `app/[locale]/layout.tsx`, `AppProviders` | Bỏ SocketProvider, tách layout |
| `i18n.config.ts`, `i18n/routing.ts` | Xem Q4 (giữ 4 locale hay còn vi/en) |
| `.env.example`, `README.md` | Thêm `GITHUB_TOKEN`, `GITHUB_USERNAME`, `SITE_URL`, `CONTACT_TO_EMAIL` |

### Đề xuất xoá (⚠️ cần bạn đồng ý từng nhóm, xem Q3)
| Nhóm | File | Lý do |
|---|---|---|
| a. SQL editor | `app/api/admin/sql-query`, `sql-schema`, `components/admin/database/*`, `lib/modules/admins/sql_query`, `lib/utils/sql-*`, `useSqlAutocomplete`, `sql-keywords` | Rủi ro bảo mật cao, đã có psql/pgAdmin thay thế |
| b. Realtime | `realtime/*`, `lib/realtime`, `SocketProvider`, `lib/utils/realtime.ts`, script `realtime`, deps socket.io | Không dùng |
| c. RBAC đầy đủ | `app/api/rbac/*`, `app/api/permissions/*`, `lib/modules/rbac`, 9 model RBAC, `settings/{roles,permissions,users}`, `components/admin/{roles,permissions,users}` | Site 1 admin, chỉ cần `users.role` |
| d. Đăng ký / invite | `register`, `activate`, `auth/invite*`, `utils/verify-email`, SSO Facebook (giữ Google?) | Không cho người lạ tạo tài khoản |
| e. Thừa khác | `admin/ads`, `admin/notifications`, `RightPanel`, `Sidebar` cũ, `public/{next,vercel,ocr-logo,…}.svg`, các script i18n một lần (`split-*`, `cleanup-*`) | Không dùng |

Bảng DB tương ứng (RBAC, advertisements) **không drop** trong v2. Code chỉ ngừng dùng chúng, dữ liệu vẫn giữ nguyên.

---

## 8. Các phase & checklist

Mỗi phase kết thúc khi `npm run build` + `npm run lint` pass và đã commit.

### Phase 1: Nền tảng & dọn dẹp
- [ ] Tạo branch `rebuild/v2`
- [ ] Sửa build fail (locale `logs`)
- [ ] Xoá các nhóm đã được duyệt ở mục 7
- [ ] Thêm deps: `zod`, (Markdown: `unified remark-gfm rehype-slug rehype-autolink-headings rehype-sanitize shiki`) hoặc `sanitize-html`
- [ ] Migration `2026_12_v2.sql` + seed placeholder
- [ ] Design tokens, fonts (`next/font`), dark/light, `globals.css` mới
- [ ] `SiteLayout` (header sticky, menu mobile bằng Sheet, LanguageSwitcher, ThemeToggle) + `SiteFooter`

### Phase 2: Trang public
- [ ] `site_settings` module + Home (hero, about ngắn, stack, CTA)
- [ ] About (bio, Timeline, skills, CV)
- [ ] Contact + `/api/contact` (zod, honeypot, rate limit, mail)
- [ ] Trang 404 / 403 / error mới

### Phase 3: Blog
- [ ] Viết lại list/detail/category/tag thành Server Component + ISR
- [ ] Pipeline render: markdown → HTML (shiki) / HTML cũ → sanitize; TOC, reading time
- [ ] Like / share / comment (client islands), bài liên quan, đếm view
- [ ] Tìm kiếm (Postgres `ILIKE` → nâng lên `tsvector` nếu cần)
- [ ] RSS

### Phase 4: Projects & Docs
- [ ] `lib/integrations/github.ts`, `npm.ts` + cache Redis fallback
- [ ] Module `featured_projects`, `doc_links`
- [ ] Trang Projects (featured, lọc, tìm kiếm, section thư viện) + spotlight Underverse ở Home
- [ ] Trang Docs

### Phase 5: Admin
- [ ] AdminLayout + guard server-side (`requireAdmin()` trong layout và từng API)
- [ ] Dashboard số liệu
- [ ] Posts: list (DataTable, lọc trạng thái), editor (Q2), SEO fields, upload ảnh, preview, schedule
- [ ] Categories, Tags, Comments moderation, Messages
- [ ] Projects (chọn từ danh sách repo GitHub), Doc links
- [ ] Site settings (form theo từng key, có tab vi/en)

### Phase 6: SEO, performance, a11y
- [ ] `generateMetadata` toàn bộ, OG image động (`next/og`), sitemap, robots, JSON-LD `Person` + `BlogPosting`, hreflang
- [ ] `revalidateTag` khi admin lưu
- [ ] Lighthouse: Perf ≥ 90, A11y ≥ 95, SEO 100 (ghi kết quả vào đây)
- [ ] Kiểm tra bàn phím, contrast, `prefers-reduced-motion`

### Phase 7: Hoàn thiện
- [ ] Dọn i18n keys thừa (`npm run i18n:check`)
- [ ] Cập nhật README, `.env.example`, Docker build thử
- [ ] Xoá `PLAN.md` cũ, đánh dấu plan này hoàn thành

---

## 9. Rủi ro
| Rủi ro | Giảm thiểu |
|---|---|
| GitHub API rate limit (60 req/h khi không có token) | ISR 1h + Redis fallback + `GITHUB_TOKEN` |
| Bài HTML cũ chứa markup lạ | `content_format='html'` + sanitize whitelist, kiểm tra từng bài |
| Xoá RBAC làm vỡ auth | Kiểm tra mọi chỗ import `rbac` trước khi xoá; guard chỉ dựa trên `users.role` |
| underverse thiếu component/bug | Viết wrapper ở `components/ui`; ghi lại issue để sửa ở thư viện |
| Thông tin cá nhân chưa có | Seed placeholder `[[ĐIỀN: …]]`, admin sửa được, hiện danh sách còn thiếu trên dashboard |

---

## 10. Câu hỏi cần bạn trả lời trước khi code

- **Q1. Thông tin cá nhân**: prompt còn để trống placeholder. Bạn điền giúp (tên hiển thị, tagline, bio, kỹ năng, timeline, email/social), hoặc đồng ý để placeholder rồi nhập qua admin sau.
- **Q2. Editor bài viết**:
  - **(Khuyến nghị) Markdown**: lưu markdown, render server-side bằng shiki. Code block đẹp, dễ backup, hợp blog kỹ thuật. Editor: textarea + preview song song.
  - UEditor (underverse, lưu HTML): dogfood thư viện của bạn, WYSIWYG, nhưng code highlight và sanitize khó hơn.
  - Cả hai cách đều giữ bài HTML cũ nhờ cột `content_format`.
- **Q3. Xoá code**: đồng ý xoá những nhóm nào ở mục 7 (a/b/c/d/e)? Với nhóm d: giữ SSO Google để admin login không?
- **Q4. Ngôn ngữ**: hiện có 4 locale (en, vi, ko, ja). Prompt nói vi + en. Bỏ ko/ja không? Bài blog có cần bản dịch song ngữ, hay mỗi bài một ngôn ngữ (cột `posts.locale`)?
- **Q5. Thiết kế**: đồng ý hướng **A (Editorial Engineer)** hay chọn B/C?
- **Q6. Comment**: cho khách vãng lai comment (tên + email) có duyệt trước, hay bắt buộc duyệt / tắt hẳn?
- **Q7. Repo featured**: danh sách mục 0.4 đã đúng chưa? Underverse UI có repo public không (để link GitHub)?
