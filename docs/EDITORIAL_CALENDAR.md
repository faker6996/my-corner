# Lịch biên tập 12/2026 – 12/2027

Mục tiêu: **mỗi tuần một bài** (cặp vi + en, liên kết `translation_key`), đăng **Thứ 2, 08:00 giờ Việt Nam** (`published_at` = Thứ 2 01:00 UTC, `status = 'scheduled'`).
Bài tự hiện khi `published_at <= NOW()` (`IS_PUBLIC` trong `post_repo.ts`). Danh sách bài được cache tối đa 1 giờ nên bài có thể xuất hiện muộn nhất ~09:00.

Quy tắc: viết theo `docs/WRITING_GUIDE.md`. Mỗi bài phải có số đo hoặc dấu vết lỗi thật, ghi ở cột "Bằng chứng". Không có cách đo thật thì đổi chủ đề, không bịa số. Chủ đề trùng bài đã đăng cũng đổi (ví dụ `lock_timeout` đã có trong bài expand/contract).
Luôn viết trước ít nhất 4 tuần. Khi còn dưới 4 bài `scheduled` thì viết đợt mới.

## Series

| Mã | Series | Số bài |
|---|---|---|
| NODE | Node.js runtime từ bên trong | 5 |
| PG | PostgreSQL thực chiến (tiếp nối loạt index) | 10 |
| SEC | Bảo mật web thực chiến | 8 |
| AGENT | Làm việc với coding agent | 9 |
| OBS | Observability cho app nhỏ | 5 |
| REDIS | Redis ngoài rate limit | 4 |
| NEXT | Next.js 16 khi tự host | 6 |
| OPS | DevOps một server | 7 |
| — | Bài lẻ / tổng kết | 1 |

## Lịch

Trạng thái: ✅ đã lên lịch trong DB · ✍️ đang viết · ⏳ chưa viết

| # | Thứ 2 | Series | Chủ đề (vi) | Bằng chứng | Danh mục | TT |
|---|---|---|---|---|---|---|
| 1 | 2026-12-14 | NODE 1 | Event loop bị chặn: đo độ trễ bằng `monitorEventLoopDelay` và tìm đoạn code thủ phạm | Script đo p50/p99 trước/sau khi chuyển JSON lớn / regex khỏi luồng chính | Lập trình | ✅ |
| 2 | 2026-12-21 | PG 1 | MVCC và VACUUM: vì sao bảng 10 MB phình lên sau loạt UPDATE | Postgres 17 trong Docker: `pg_relation_size`, `n_dead_tup` trước/sau UPDATE, VACUUM, VACUUM FULL | Database | ✅ |
| 3 | 2026-12-28 | SEC 1 | Băm mật khẩu bằng bcrypt: chọn cost bằng số đo, và vì sao cần hash giả khi email không tồn tại | Đo thời gian `bcrypt.hash` theo cost 10–14; đo login có/không có `DUMMY_HASH` | Lập trình | ✅ |
| 4 | 2027-01-04 | AGENT 1 | Biến quy tắc dự án thành ESLint rule để agent không vượt rào kiến trúc | Output `eslint` thật khi cố import repository từ `app/`, cấu hình `no-restricted-imports` của repo | Ghi chép | ✅ |
| 5 | 2027-01-11 | REDIS 1 | Cache stampede: khi key hết hạn và 200 request cùng đập vào DB | Redis + Postgres trong Docker: đếm số query xuống DB khi không khoá / có khoá / có stale-while-revalidate | Lập trình | ✅ |
| 6 | 2027-01-18 | PG 2 | Phân trang OFFSET chậm dần ở trang cuối: chuyển sang keyset pagination | `EXPLAIN ANALYZE` trên 1 triệu dòng, OFFSET 0 / 100k / 900k so với keyset | Database | ✅ |
| 7 | 2027-01-25 | NODE 2 | Streams và backpressure: xử lý file 1 GB mà RAM không phình | Đo RSS đỉnh khi `readFile` / pipe thủ công bỏ qua backpressure / `pipeline()` | Lập trình | ✅ |
| 8 | 2027-02-01 | SEC 2 | Xoay vòng refresh token: dùng một lần, và chuyện gì xảy ra khi hai tab refresh cùng lúc | Postgres: hai transaction consume cùng token song song, kết quả `UPDATE … RETURNING` | Lập trình | ✅ |
| 9 | 2027-02-08 | AGENT 2 | Review code do agent viết: checklist 10 phút trước khi merge | Diff thật của dự án, lỗi đã bắt được khi review | Ghi chép | ✅ |
| 10 | 2027-02-15 | OBS 1 | Log có cấu trúc (JSON) cho app Node.js: đủ để grep, đủ để tìm request lỗi | So sánh log text và JSON khi truy một request lỗi bằng `jq` | DevOps | ✅ |
| 11 | 2027-02-22 | PG 3 | Isolation level trong PostgreSQL: lost update, write skew và khi nào cần SERIALIZABLE | Hai session tái hiện từng hiện tượng, lỗi `40001` | Database | ✅ |
| 12 | 2027-03-01 | NEXT 1 | Server Actions hay Route Handlers: chọn theo ai gọi và lỗi trả về ra sao | Hai bản cài đặt cùng một form, so request/response thật | Lập trình | ✅ |
| 13 | 2027-03-08 | SEC 3 | CSRF năm 2027: SameSite cookie chặn được gì và không chặn được gì | Trang thử nghiệm cross-site, request kèm/không kèm cookie theo từng giá trị SameSite | Lập trình | ✅ |
| 14 | 2027-03-15 | OPS 1 | Ổ đĩa đầy lúc 2 giờ sáng: log Docker không giới hạn và cách giới hạn | `du` / `docker system df`, cấu hình `max-size`, `max-file` | DevOps | ✅ |
| 15 | 2027-03-22 | AGENT 3 | Vòng phản hồi cho coding agent: đo và rút ngắn `npm run check` | Thời gian `tsc`/`eslint` thật của repo, trước/sau incremental và cache | Ghi chép | ✅ |
| 16 | 2027-03-29 | NODE 3 | Rò rỉ bộ nhớ trong Node.js: đọc heap snapshot để tìm thủ phạm | Tái hiện leak bằng Map/closure, so hai heap snapshot | Lập trình | ✅ |
| 17 | 2027-04-05 | PG 4 | Advisory lock: chạy job đúng một lần khi có nhiều instance | Nhiều process cùng chạy job, đếm số lần chạy với/không có `pg_try_advisory_lock` | Database | ⏳ |
| 18 | 2027-04-12 | REDIS 2 | Distributed lock bằng Redis: `SET NX PX` đủ dùng khi nào và hỏng ở đâu | Tái hiện lock hết hạn giữa chừng, fencing token | Lập trình | ⏳ |
| 19 | 2027-04-19 | OBS 2 | Metrics kiểu RED cho API Next.js với Prometheus | `/metrics` thật, truy vấn PromQL rate/error/duration | DevOps | ⏳ |
| 20 | 2027-04-26 | SEC 4 | Content Security Policy với nonce trong Next.js mà không phá trang | Báo cáo vi phạm CSP thật, header trước/sau | Lập trình | ⏳ |
| 21 | 2027-05-03 | NEXT 2 | Streaming và Suspense: TTFB giảm nhưng LCP có giảm không? | Đo TTFB/LCP bằng Lighthouse/WebPageTest, có và không có streaming | Lập trình | ⏳ |
| 22 | 2027-05-10 | AGENT 4 | File ngữ cảnh cho agent (CLAUDE.md, AGENTS.md): viết gì thì agent thực sự làm theo | Các quy tắc bị bỏ qua và quy tắc đã chuyển thành lint | Ghi chép | ⏳ |
| 23 | 2027-05-17 | PG 5 | Full-text search tiếng Việt trong PostgreSQL: `unaccent`, `tsvector` và giới hạn | So kết quả tìm có dấu/không dấu, thời gian query với GIN | Database | ⏳ |
| 24 | 2027-05-24 | OPS 2 | Backup PostgreSQL chỉ có giá trị khi đã restore thử | Diễn tập `pg_dump` → restore, đo thời gian, lỗi gặp phải | DevOps | ⏳ |
| 25 | 2027-05-31 | NODE 4 | Worker threads: đưa việc nặng CPU ra khỏi luồng chính | Đo latency API khi resize ảnh trên luồng chính và trên worker | Lập trình | ⏳ |
| 26 | 2027-06-07 | SEC 5 | Upload file an toàn: SVG chứa script, file đa định dạng và vì sao nên re-encode ảnh | Thử upload file độc, kết quả qua pipeline sharp → WebP | Lập trình | ⏳ |
| 27 | 2027-06-14 | OBS 3 | Tracing với OpenTelemetry: nhìn thấy một request đi qua Next.js, Postgres, Redis | Trace thật, span chậm nhất | DevOps | ⏳ |
| 28 | 2027-06-21 | AGENT 5 | Viết một MCP server nhỏ để agent đọc được dữ liệu dự án | Code server, phiên làm việc thật với agent | Ghi chép | ⏳ |
| 29 | 2027-06-28 | PG 6 | JSONB hay cột thường: đo kích thước, tốc độ và độ khó migration | Bảng 1 triệu dòng hai kiểu, kích thước + query | Database | ⏳ |
| 30 | 2027-07-05 | NEXT 3 | Tự host `next/image`: CPU, cache và khi nào nên tắt tối ưu ảnh | Đo CPU/latency lần đầu và khi có cache | Lập trình | ⏳ |
| 31 | 2027-07-12 | REDIS 3 | Hàng đợi job bằng Redis Streams và consumer group | Tái hiện worker chết giữa chừng, `XPENDING` / `XCLAIM` | Lập trình | ⏳ |
| 32 | 2027-07-19 | OPS 3 | Pipeline Jenkins có healthcheck và rollback tự động | Jenkinsfile thật, một lần deploy hỏng được rollback | DevOps | ⏳ |
| 33 | 2027-07-26 | SEC 6 | SSRF: khi server tải URL hộ người dùng | Tái hiện truy cập `169.254.169.254` / mạng nội bộ, cách chặn | Lập trình | ⏳ |
| 34 | 2027-08-02 | AGENT 6 | Chi phí khi làm việc với agent: đo token, prompt cache và chỗ tốn tiền thật | Số liệu usage thật của một tuần làm việc | Ghi chép | ⏳ |
| 35 | 2027-08-09 | PG 7 | `pg_stat_statements`: tìm 5 query đáng tối ưu nhất mà không đoán | Output thật trên DB dev, trước/sau tối ưu | Database | ⏳ |
| 36 | 2027-08-16 | NODE 5 | Timeout và huỷ request với AbortSignal: không để request treo mãi | Tái hiện upstream treo, đo số socket mở | Lập trình | ⏳ |
| 37 | 2027-08-23 | OBS 4 | Cảnh báo không gây phiền: SLO, error budget cho site cá nhân | Quy tắc cảnh báo, số lần báo động giả trước/sau | DevOps | ⏳ |
| 38 | 2027-08-30 | NEXT 4 | SEO đa ngôn ngữ với next-intl: hreflang, canonical, sitemap | Kiểm tra bằng curl/Search Console, lỗi đã gặp | Lập trình | ⏳ |
| 39 | 2027-09-06 | PG 8 | Deadlock trong PostgreSQL: đọc log và sửa thứ tự khoá | Tái hiện deadlock, log `deadlock detected` | Database | ⏳ |
| 40 | 2027-09-13 | AGENT 7 | Để agent viết migration SQL mà không làm mất dữ liệu | Migration sai thật bị chặn, quy trình kiểm | Ghi chép | ⏳ |
| 41 | 2027-09-20 | SEC 7 | Secret lọt vào Docker image và lịch sử Git: tìm và xoá | `docker history`, quét bằng trivy/gitleaks | DevOps | ⏳ |
| 42 | 2027-09-27 | OPS 4 | `depends_on` và healthcheck trong Docker Compose: container chạy chưa chắc đã sẵn sàng | Tái hiện app khởi động trước DB, log lỗi | DevOps | ⏳ |
| 43 | 2027-10-04 | REDIS 4 | Redis hết bộ nhớ: `maxmemory`, chính sách eviction và key không TTL | Đổ dữ liệu tới giới hạn, quan sát eviction theo từng policy | Lập trình | ⏳ |
| 44 | 2027-10-11 | NEXT 5 | Soi bundle client của Next.js: cắt JavaScript không cần thiết | Bundle analyzer trước/sau, KB thật | Lập trình | ⏳ |
| 45 | 2027-10-18 | PG 9 | Partitioning theo thời gian: khi nào đáng làm và cái giá phải trả | Bảng log 10 triệu dòng, xoá dữ liệu cũ bằng DROP partition | Database | ⏳ |
| 46 | 2027-10-25 | AGENT 8 | Eval cho tính năng dùng LLM: đo chất lượng trước khi đổi prompt | Bộ eval nhỏ, điểm trước/sau | Ghi chép | ⏳ |
| 47 | 2027-11-01 | OBS 5 | Healthcheck và giám sát uptime từ bên ngoài | Endpoint `/api/health`, lần sự cố được phát hiện | DevOps | ⏳ |
| 48 | 2027-11-08 | SEC 8 | Lỗ hổng từ dependency: `npm audit`, lockfile và cập nhật có kiểm soát | Output audit thật của repo, quy trình cập nhật | Lập trình | ⏳ |
| 49 | 2027-11-15 | OPS 5 | Deploy không downtime trên một server bằng Docker và nginx | Đo request lỗi khi deploy kiểu cũ và kiểu mới | DevOps | ⏳ |
| 50 | 2027-11-22 | PG 10 | Point-in-time recovery: khôi phục DB về trước lúc lỡ tay xoá | Diễn tập WAL archive + restore tới mốc thời gian | Database | ⏳ |
| 51 | 2027-11-29 | NEXT 6 | Revalidate theo tag: những lần cache không chịu làm mới | Các lỗi cache thật trên site này, cách gỡ | Lập trình | ⏳ |
| 52 | 2027-12-06 | AGENT 9 | Debug cùng agent: đưa log, trace và giả thuyết thay vì "sửa giúp tôi" | Một phiên debug thật, các bước | Ghi chép | ⏳ |
| 53 | 2027-12-13 | OPS 6 | Cron hay systemd timer cho job định kỳ trên server | Job lỡ chạy khi server tắt, `Persistent=true` | DevOps | ⏳ |
| 54 | 2027-12-20 | OPS 7 | TLS và HTTP/2 sau edge proxy: kiểm tra chứng chỉ và giao thức bằng curl/openssl | Output `openssl s_client`, `curl -w` thật | DevOps | ⏳ |
| 55 | 2027-12-27 | — | Một năm viết mỗi tuần một bài: số liệu thật từ blog | Số liệu view/like/comment từ DB | Ghi chép | ⏳ |

## Cách lên lịch một bài

Nơi lưu: **nội dung ở DB** (bảng `posts`), **ảnh ở storage upload** (`/uploads/…`). Bản nháp chỉ là đầu vào làm việc trên máy, nằm trong `data/scheduled/` (đã gitignore cùng `data/`), không commit. Muốn sửa bài đã lên lịch thì sửa trong /admin, hoặc sửa nháp rồi chạy lại với `--update`.

Mỗi bài là một thư mục `data/scheduled/<NN>-<chủ-đề>/`:

- `meta.json`: ngày đăng (`publishAt`, giờ VN), danh mục (slug), tag, tiêu đề/slug/excerpt/SEO cho vi và en.
- `vi.html`, `en.html`: nội dung; ảnh tham chiếu bằng tên file (`src="fig-1.svg"`).
- `images.mjs`: vẽ `cover.svg`, `fig-*.svg` bằng helper `_lib/svg.mjs` (1680×720, giấy/mực/cam).
- `bench/`: script thử nghiệm gốc cho số liệu trong bài.
- `.uploads.json`: do script tạo, ghi URL `/uploads/…` đã upload để chạy lại không upload trùng.

```bash
node --env-file=.env scripts/schedule-post.mjs data/scheduled/09-* --dry-run   # chỉ lint
node --env-file=.env scripts/schedule-post.mjs data/scheduled/09-*             # upload ảnh + insert scheduled
```

Script đi qua code của app: ảnh qua `storeUpload()` (WebP, `yyyy/mm/<uuid>.webp`, bảng `media`; DB chỉ giữ URL), bài qua `postApp.saveBilingual()` (sanitize, slug, reading time, `translation_key`). Bài có slug vi đã tồn tại thì bỏ qua.

Ảnh được ghi vào `UPLOAD_DIR` của máy chạy script (`./data/uploads`). **Sau đó phải chép sang storage trên server trước ngày đăng** (cùng uid 1001 với container):

```bash
cd data/uploads && grep -ho '/uploads/[^"]*' ../scheduled/*/.uploads.json | sed 's|^/uploads/||' \
  | tar cf - -T - | ssh ai_dev 'tar xf - -C /mnt/inf_storage/bachtv/my-corner/uploads'
```
