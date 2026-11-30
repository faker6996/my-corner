# my-corner — quy tắc dự án

Site cá nhân của Trần Văn Bách: portfolio + blog + docs hub + admin. Production (dev): https://bachtv.aistudio.com.vn.
Đọc file này trước khi sửa code. Rule có dấu 🔒 được ESLint chặn tự động (`npm run lint`, chạy cả trong Docker build).

## Lệnh

```bash
npm run dev            # http://localhost:3000 (dùng .env, DB/Redis dùng chung trên ai_dev)
npm run check          # tsc + eslint — PHẢI pass trước khi commit
npm run build          # không cần DB
npm run db:migrate     # schema.sql (idempotent) + database/migrations/*
node scripts/generate-icons.mjs   # sau khi sửa app/icon.svg
```

Next.js 16 khác bản cũ: đọc `node_modules/next/dist/docs/` trước khi dùng API lạ (middleware tên là `proxy.ts`, `revalidateTag(tag, profile)` cần 2 tham số…).

## Kiến trúc

```
app/api/**/route.ts  →  lib/modules/<m>/applications/*_app.ts  →  repositories/*_repo.ts  →  PostgreSQL
app/[locale]/**/page.tsx (Server Component) ─┘
components/** (client)  →  lib/client/api.ts  →  /api/*
```

- 🔒 `app/**` và `components/**` **không** import `repositories/*` hay `@/lib/core/db`. Mọi đọc/ghi đi qua `*_app.ts`.
- 🔒 `components/admin/**`, `components/ui/**`, `lib/client/**` là code client: không import `@/lib/{core,modules,auth,http,integrations,content}` (chỉ `import type`).
- 🔒 Không import `next/cache` ngoài `lib/core/cache.ts`. Dùng `cached(fn, key, [TAGS.x])` để đọc và `invalidate(TAGS.x)` sau mỗi lần ghi.
- Module mới: `lib/modules/<m>/{applications,repositories}/` + `schemas.ts` (zod). Kiểu dữ liệu dùng chung đặt ở `lib/models/`.
- Repository: chỉ SQL có tham số (`$1`), map row snake_case → camelCase, ngày trả về ISO string (`iso()`). Không có business logic.
- Application: validate nghiệp vụ, gọi repo, `invalidate()` cache, ném `AppError` (`notFound()`, `conflict()`…). Không đụng `Request`/`Response`.
- File server-only mở đầu bằng `import "server-only";`.

## API route

- Luôn bọc `route(async (req, { params }) => …)` từ `lib/http/handler`.
- Input: `readJson(req, schema)` / `readQuery(req, schema)` / `parseId(id)`. Không đọc `req.json()` thô, không tin dữ liệu chưa qua zod.
- Output: `ok(data)` · `created(data)` · `noContent()`. Lỗi → `{ error: { code, message, details? } }` với HTTP status thật. Không trả 200 kèm `success:false`.
- `/api/admin/**`: dòng đầu tiên là `await requireAdmin(req)`. Trang admin được bảo vệ ở `app/[locale]/admin/layout.tsx` — đó là lớp phụ, API vẫn phải tự kiểm tra.
- Endpoint public có ghi dữ liệu (comment, like, contact, login…): `rateLimit(bucket, identity, limit, windowSeconds)`; form công khai có honeypot `website`.
- Không lưu IP thô — dùng `visitorHash(req)`.

## Bảo mật

- HTML bài viết (UEditor) được sanitize khi lưu (`sanitizeArticleHtml`) **và** khi render (`renderArticle`). Không `dangerouslySetInnerHTML` với dữ liệu chưa qua hai hàm này; JSON-LD phải escape `<`.
- Không bao giờ thêm endpoint chạy SQL thô, đăng ký user công khai hay RBAC phức tạp — site chỉ có một vai trò `admin`.
- Secret chỉ nằm trong `.env` / `.env.prod` (đã gitignore) và Jenkins credential `my-corner-env-dev`. Không hardcode mật khẩu, kể cả trong seed SQL hay comment.
- Redirect sau đăng nhập phải qua `safeNextPath()`.
- File upload chỉ qua `storeUpload()` (giới hạn loại/kích thước, ảnh re-encode WebP) và phục vụ qua `app/uploads/[...path]`.

## Dữ liệu & nội dung

- Schema: `database/schema.sql` chỉ `CREATE … IF NOT EXISTS`, không `DROP`. Thay đổi mới → file `database/migrations/NNN_ten.sql` (chạy một lần, có transaction).
- Không bịa thông tin cá nhân (kinh nghiệm, công ty, số liệu, testimonial). Nội dung cá nhân nhập ở /admin → Nội dung trang; ô trống thì section ẩn đi.
- Số liệu hiển thị phải lấy từ nguồn thật (GitHub API, npm API, DB).

## i18n

- Locale: `vi` (mặc định), `en`. Mọi chuỗi UI nằm trong `messages/vi.json` **và** `messages/en.json` với cùng key — thêm key là thêm ở cả hai file. Key được type-check qua `global.d.ts`.
- Đếm số dùng ICU plural: `"{count, plural, other {# bài}}"`.
- Link nội bộ dùng `Link`/`useRouter` từ `@/i18n/navigation` (tự thêm locale), không dùng `next/link` trong `[locale]`.

## Render & cache

- Trang public là Server Component, gọi `*App` trực tiếp (không fetch `/api`). `(site)/layout.tsx` gọi `connection()` nên build không cần DB; dữ liệu lấy qua `cached()`.
- Client component chỉ dùng cho phần tương tác (like, comment, filter, theme, editor).
- Route mới phải có `generateMetadata` (title, description, canonical, languages). Trang admin/auth là `noindex`.

## Giao diện — "Editorial Engineer"

- Token ở `app/globals.css`: nền giấy `--paper`, chữ mực `--ink`, **một** màu nhấn `--signal` (#FF5B1F). Không thêm màu tuỳ tiện, không gradient tím, không glow, không emoji làm icon (dùng `lucide-react`).
- Font: `display` (Bricolage Grotesque, hỗ trợ tiếng Việt) cho tiêu đề, Geist cho chữ thường, `eyebrow`/mono cho nhãn, số liệu, code.
- Bố cục: `wrap` (max 1200px, lề hai bên bằng nhau), `section-y`, grid 12 cột; ô grid có nội dung dài cần `min-w-0`.
- Ưu tiên component của `@underverse-ui/underverse` (Button, Input, Textarea, Modal, Sheet, Badge, Switch, Toast, UEditor…); bo góc chung `borderMode: "md"` đặt ở `components/providers.tsx`.
- Motion: hero dùng `data-enter` + `--i` (xuất hiện một lần); hover dùng `card-lift`, `link-draw`, `zoom-frame`. Không fade-in theo scroll, không parallax. Tôn trọng `prefers-reduced-motion` (đã xử lý trong CSS).
- Accessibility: control có nhãn, vùng chạm ≥ 44px (`min-h-11`), ảnh có `alt` (ảnh trang trí `alt=""`), heading theo thứ tự.
- Logo: nguồn duy nhất `app/icon.svg`; component `components/ui/logo.tsx`. Không vẽ lại logo ở chỗ khác.

## Bài viết blog

- Viết theo `docs/WRITING_GUIDE.md`: mở đầu bằng tình huống cụ thể, H2 là phát hiện/cơ chế/quyết định, có số đo hoặc dấu vết thất bại thật, mục "Điều rút ra" (mục "Nếu làm lại" chỉ dùng khi phù hợp cho bài kể dự án/postmortem).
- Văn phong tiếng Việt tự nhiên (blog cá nhân): dùng "mình" hoặc "tôi" nhất quán (không dùng "chúng tôi" cho việc cá nhân), tránh câu dịch máy (lạm dụng `;`, `", thứ mà…"`, bị động kiểu Anh), giữ thuật ngữ dev quen dùng (`rolling deploy`, `edge proxy`, `lock queue`…), trình bày bullet có nhãn in đậm và dùng `blockquote` cho lưu ý quan trọng.
- Mỗi bài có bản vi và en liên kết bằng `translation_key` (viết tự nhiên theo từng ngôn ngữ, không dịch 1–1). API `PUT /api/admin/posts/:id` thiếu `translationOfId` sẽ **huỷ liên kết**.
- Hình tự vẽ, chữ tiếng Anh; chú thích bằng thuộc tính `title` của ảnh (render thành `<figure>` có đánh số).

## Code style

- TypeScript strict, không `any` (🔒), không biến thừa (🔒), không `console.log` ngoài `lib/core/logger.ts` (🔒 cảnh báo).
- Comment giải thích *vì sao*, không mô tả lại code. Không để code chết, file thừa hay TODO không có chủ.
- Đặt tên: file kebab-case cho component, `*_app.ts` / `*_repo.ts` cho module; hàm/biến camelCase; cột DB snake_case.

## Deploy (ai_dev, 192.168.210.100)

- Container `my-corner` trên `127.0.0.1:3006`, network `network_default` (Postgres `inf_vn_db` → DB `my_corner`; Redis `redis`, key prefix `my-corner:`).
- Upload: host `/mnt/inf_storage/bachtv/my-corner/uploads` (uid 1001) ↔ container `/app/data/uploads`.
- nginx host `bachtv.aistudio.com.vn` (:8083): `/` → my-corner, `/porfolio/` → portfolio cũ (:3005). Sửa file root qua docker, luôn backup trước và chạy `nginx -t`.
- Jenkins: `Jenkinsfile` (build → migrate → deploy → healthcheck), credential `my-corner-env-dev`.

## Git

- Làm trực tiếp trên `main`. Commit nhỏ, message dạng `type(scope): mô tả` (feat, fix, refactor, chore, docs).
- Trước commit: `npm run check`. Không commit `.env*` (trừ `.env.example`), `data/`, `*.tsbuildinfo`.
