# Hướng dẫn viết bài cho blog

Áp dụng cho mọi bài kỹ thuật trên bachtv.aistudio.com.vn. Kết hợp chuẩn bằng chứng của các engineering blog quốc tế (Cloudflare, Stripe, Discord, Fly.io, Redis, Julia Evans, Mitchell Hashimoto) với văn phong tự nhiên, dễ đọc lướt của cộng đồng dev Việt (như Viblo).

## Nguyên tắc

1. **Viết về điều đã làm hoặc đã đo, không viết lại tài liệu.** Một bài đáng đọc khi nó chứa thứ người đọc không tìm thấy trong docs chính thức: một lỗi thật, một con số đo được, phương án đầu tiên bị gãy và lý do phải đổi.
2. **Không bịa.** Không số liệu, không trải nghiệm, không trích dẫn nào không kiểm chứng được. Số đo ghi rõ cách đo. Ước lượng thì gắn nhãn rõ ("đây là xu hướng, chưa phải phép đo").
3. **Song ngữ `vi` + `en`, nhưng không dịch máy 1–1.** Hai bản liên kết bằng "Bản dịch của bài" trong editor, dùng chung cấu trúc H2, số liệu, code và hình minh hoạ (chữ trong hình viết tiếng Anh). Mỗi bản phải đọc tự nhiên như viết gốc bằng ngôn ngữ đó.

## Chọn đúng khuôn bài

Không ép mọi chủ đề vào một giọng báo cáo duy nhất. Chọn khuôn phù hợp với bài toán:

- **Sổ tay / Giải phẫu cơ chế** (kiểu Julia Evans, Cloudflare): dựng mô hình tư duy (mental model) trước, minh hoạ bằng ví dụ nhỏ tái hiện được (output thật), rồi chỉ các bẫy dễ dính.
- **Hậu kiểm / Tối ưu thực chiến** (kiểu Cloudflare, Discord, Fly.io): tình huống hoặc nút thắt thật → cách làm đơn giản ban đầu gãy ở đâu → truy vết nguyên nhân → bản sửa trước/sau → số đo và đánh đổi.
- **Nhật ký kiến trúc / Góc nhìn cá nhân** (kiểu Mitchell Hashimoto, Dan Abramov, Simon Willison): bối cảnh dự án thật, các quyết định thiết kế đã chọn và phương án đã loại, điều sẽ làm khác nếu bắt đầu lại.

## Cấu trúc

| Phần | Làm gì |
|---|---|
| Tiêu đề | Nói rõ kết quả, lỗi hoặc cơ chế. Mẫu: "Làm X mà không Y", "X: vì sao Y", "Cách mình xây X". Tránh tiêu đề chung chung kiểu "Tìm hiểu về X". |
| Mở đầu (2–3 câu) | Bắt đầu bằng tình huống thực tế hoặc pha lỗi cụ thể bạn từng gặp, không mở bằng định nghĩa hàn lâm. Chốt ngắn gọn bài viết giải quyết vấn đề gì. |
| Trong bài này | 3–5 gạch đầu dòng (mỗi ý có thể mở bằng nhãn in đậm) nêu bài sẽ trả lời gì, kèm một dòng chỉ đường nếu người đọc muốn nhảy thẳng tới phần tra cứu. |
| Thân bài | Kể theo đúng diễn biến thực tế: bắt đầu đơn giản → điều gì hỏng → vì sao → đổi thành gì → đo được gì. Đừng giấu phương án sai đầu tiên. |
| Tiêu đề mục (H2) | Mỗi H2 là một **phát hiện, cơ chế hoặc quyết định**, không dùng nhãn chung chung kiểu "Giới thiệu", "Kết quả", "Kết luận". |
| Lưu ý / Gotchas | Dùng khối `blockquote` (`> **Lưu ý:** …`) cho cảnh báo quan trọng, cạm bẫy production hoặc tóm tắt ngắn giữa bài. |
| Bài học | Mục "Điều rút ra" (hoặc "Bài học rút ra"), mỗi bài học là một H3 khẳng định gọn kèm 1–2 câu giải thích, kèm 1–2 câu chốt nhẹ mời bạn đọc bình luận. |
| Nếu làm lại *(tuỳ chọn)* | Chỉ thêm cho bài kể dự án/postmortem khi thực sự có thứ tiếc là chưa làm sớm hơn; không cần ép vào bài sổ tay/hướng dẫn. |
| Tài liệu tham khảo | Chỉ link chính thức, đã mở thử từng link. |

## Văn phong tiếng Việt tự nhiên

Đây là blog cá nhân, không phải tài liệu dịch từ blog công ty nước ngoài.

- **Ngôi xưng nhất quán:** Dùng **"mình"** (gần gũi, chia sẻ như đồng nghiệp, hợp phong cách Viblo/dev blog Việt) hoặc **"tôi"** (chững chạc) cho toàn bài. Chỉ dùng **"nhóm mình" / "chúng tôi"** khi thực sự kể việc làm theo team. Bản tiếng Anh tương ứng dùng **"I"** cho việc cá nhân, **"we"** cho việc nhóm/hệ thống, **"you"** khi hướng dẫn.
- **Tránh văn dịch (translationese):**
  - Không lạm dụng dấu chấm phẩy (`;`) ghép hai vế đối xứng kiểu tiếng Anh. Tách thành hai câu ngắn hoặc nối bằng từ tiếng Việt tự nhiên (`còn`, `nhưng`, `vì vậy`, `nên`, `trong khi đó`).
  - Tránh cụm dịch thẳng từ `, which…` như `", thứ mà…"`, `", thứ giải thích…"`, `"điều đó có nghĩa là…"` và kiểu tỉnh lược cụt cuối câu theo tiếng Anh (ví dụ `"…thì vẫn là"` dịch từ `"…still is"`). Hãy viết rõ chủ ngữ và vị ngữ cho trọn ý.
  - Ưu tiên **câu chủ động** thay vì bị động kiểu Anh (`được phục vụ bởi`, `được giữ suốt thời gian đó`, `phát sinh từ đó`).
  - Có câu dẫn/chuyển ý mượt giữa các đoạn (`Thực tế là…`, `Điểm dễ dính bẫy ở đây là…`, `Nói gọn lại…`), tránh cảm giác ghép gạch đầu dòng khô cứng.
  - **Bài test đọc thành tiếng:** Nếu đọc nhẩm một câu mà thấy không bao giờ mình nói vậy với đồng nghiệp, viết lại câu đó.
- **Thuật ngữ Anh–Việt:**
  - Giữ nguyên thuật ngữ chuyên ngành phổ biến với dev Việt (`deploy`, `rolling deploy`, `edge proxy`, `rate limit`, `commit`, `rebase`, `lock queue`, `drain request`, `fallback`, `staging`…) thay vì dịch sát nghĩa gây sượng ("deploy cuốn chiếu", "rút cạn request", "proxy biên").
  - Với thuật ngữ ít quen, giải thích bằng một câu thường hoặc mở ngoặc tiếng Anh ở lần đầu xuất hiện rồi dùng nhất quán.
- **Dễ đọc lướt (scannable):**
  - Đoạn ngắn 1–4 câu, một ý mỗi đoạn.
  - Danh sách nhiều ý nên mở đầu bằng nhãn in đậm (`- **Checkbox bắt buộc:** …`), giúp người đọc quét mắt vài giây là nắm được ý chính.
  - Tránh lặp đại từ mơ hồ (`nó`, `điều này`, `chúng`) khi câu trước có nhiều đối tượng — nhắc lại đúng tên biến/thành phần cho rõ nghĩa.
  - Mọi đoạn code có một câu dẫn trước và một câu chỉ ra điểm cần để ý sau; ưu tiên cặp **trước / sau** khi kể một lần sửa lỗi. Code trong bài phải khớp với repo.

## Bằng chứng

- Con số cụ thể: số lần đo, khoảng giá trị (p95/p99 chứ không chỉ trung bình), phiên bản phần mềm, môi trường đo.
- Bảng trước/sau khi so sánh phương án; ghi cả chỉ số xấu đi (ví dụ độ trễ hoặc bộ nhớ tăng).
- Một **dấu vết thất bại** thật: request `curl`, lệnh terminal, output log hoặc truy vấn cụ thể đã cho kết quả sai, và kết quả đó là gì.
- Nêu phương án đã loại và lý do loại.

## Hình

- Tự vẽ, cùng phong cách site (giấy, mực, một màu cam), chữ tiếng Anh để dùng chung cả hai bản. Không dùng ảnh stock trang trí.
- Mỗi hình minh hoạ **đúng một cơ chế** trong bài; đặt ngay sau đoạn văn nó minh hoạ và nhắc tới nó trong câu chữ ("Hình 2 cho thấy…").
- Chú thích hình: đặt thuộc tính `title` cho ảnh trong editor; trang bài viết tự đánh số ("Hình 1", "Figure 1") và hiện chú thích. `alt` mô tả nội dung hình cho trình đọc màn hình.
- Không lặp lại ảnh bìa trong thân bài.

## SEO

- Mô tả SEO 140–160 ký tự, nói rõ bài giải quyết gì.
- Tóm tắt (excerpt) 1–2 câu, khác mô tả SEO.
- Thẻ: 2–4 thẻ đúng chủ đề; danh mục: một.

## Checklist trước khi đăng

- [ ] Mở đầu bằng tình huống cụ thể, có mục "Trong bài này".
- [ ] Mỗi H2 là một phát hiện, cơ chế hoặc quyết định.
- [ ] Có ít nhất một con số đo được hoặc một dấu vết thất bại thật.
- [ ] Bản tiếng Việt đọc tự nhiên: ngôi xưng nhất quán, không lạm dụng `;`, không dùng `", thứ mà…"`, giữ thuật ngữ dev quen dùng.
- [ ] Danh sách và lưu ý (`blockquote`) trình bày gọn, dễ đọc lướt.
- [ ] Có mục "Điều rút ra" và 1–2 câu chốt nhẹ ở cuối.
- [ ] Hình có `title` (chú thích) và `alt`; không trùng ảnh bìa.
- [ ] Code khớp repo; link tham khảo đã mở thử.
- [ ] Có bản dịch và đã liên kết (`translationOfId`).
