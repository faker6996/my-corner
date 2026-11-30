# Hướng dẫn viết bài cho blog

Áp dụng cho mọi bài kỹ thuật trên bachtv.aistudio.com.vn. Rút ra từ cách các engineering blog
viết (ví dụ blog của Redis: "How we built the Redis Docs MCP for agents", "A navigable context
layer for coding agents") và từ chính các bài đã đăng ở đây.

## Nguyên tắc

1. **Viết về điều đã làm hoặc đã đo, không viết lại tài liệu.** Một bài đáng đọc khi nó chứa
   thứ người đọc không tìm thấy trong docs chính thức: một lỗi thật, một con số đo được, một
   quyết định và lý do của nó.
2. **Không bịa.** Không số liệu, không trải nghiệm, không trích dẫn nào không kiểm chứng được.
   Số đo ghi rõ cách đo. Ước lượng thì gắn nhãn là ước lượng ("đây là xu hướng, chưa phải phép đo").
3. **Mỗi bài có cả bản tiếng Việt và tiếng Anh**, liên kết bằng "Bản dịch của bài" trong editor.
   Chữ trong hình viết bằng tiếng Anh để dùng chung cho cả hai bản.

## Cấu trúc

| Phần | Làm gì |
|---|---|
| Tiêu đề | Nói rõ kết quả hoặc cơ chế. Mẫu: "Làm X mà không Y", "Cách chúng tôi xây X", "X: vì sao Y". Tránh tiêu đề chung chung kiểu "Tìm hiểu về X". |
| Mở đầu (2–3 câu) | Bắt đầu bằng một tình huống hoặc một thất bại cụ thể, không bằng định nghĩa. Câu thứ ba nói vì sao điều đó quan trọng. |
| Trong bài này | 3–5 gạch đầu dòng: bài sẽ trả lời những gì. Thêm một dòng chỉ đường: "Muốn dùng ngay, xem mục …". |
| Thân bài | Kể theo trình tự đã thực sự xảy ra: bắt đầu đơn giản → điều gì hỏng → vì sao → đổi thành gì → đo được gì. |
| Tiêu đề mục | Mỗi H2 là một **phát hiện hoặc quyết định**, không phải nhãn. "Một câu trả lời đúng che giấu truy xuất kém" thay cho "Kết quả". |
| Bài học | Một mục "Điều rút ra", mỗi bài học là một H3 có một câu khẳng định. |
| Nếu làm lại | Những gì sẽ làm khác. Thành thật về giới hạn và đánh đổi. |
| Dùng thử | Lệnh hoặc cấu hình để người đọc chạy được ngay, nếu có. |
| Tài liệu tham khảo | Chỉ link chính thức, đã mở thử từng link. |

## Câu chữ

- Đoạn ngắn: 1–4 câu. Một ý mỗi đoạn.
- Dùng "chúng tôi"/"we" cho việc đã làm, "bạn"/"you" khi hướng dẫn.
- Giải thích thuật ngữ hoặc chỉ số **bằng một câu thường** trước khi đưa bảng số.
- Mọi đoạn code có một câu dẫn trước ("Phiên bản đầu dùng hai lệnh riêng:") và một câu nói
  điều cần để ý sau. Ưu tiên cặp **trước / sau** khi kể một lần sửa lỗi.
- Code trong bài phải khớp với repo.

## Bằng chứng

- Con số cụ thể: số lần đo, khoảng giá trị, phiên bản phần mềm, môi trường đo.
- Bảng trước/sau khi so sánh hai phương án; ghi cả chỉ số xấu đi (ví dụ độ trễ tăng).
- Một "dấu vết thất bại": request, lệnh hoặc truy vấn cụ thể đã cho kết quả sai, và kết quả đó là gì.
- Nêu phương án đã loại và lý do loại.

## Hình

- Tự vẽ, cùng phong cách site (giấy, mực, một màu cam), chữ tiếng Anh. Không dùng ảnh stock
  không minh hoạ đúng nội dung.
- Mỗi hình minh hoạ **đúng một cơ chế** trong bài; đặt ngay sau đoạn văn nó minh hoạ và nhắc
  tới nó trong câu chữ ("Hình 2 cho thấy…").
- Chú thích hình: đặt thuộc tính `title` cho ảnh trong editor; trang bài viết tự đánh số
  ("Hình 1", "Figure 1") và hiện chú thích. `alt` mô tả nội dung hình cho người dùng trình đọc màn hình.
- Không lặp lại ảnh bìa trong thân bài.

## SEO

- Mô tả SEO 140–160 ký tự, nói rõ bài giải quyết gì.
- Tóm tắt (excerpt) 1–2 câu, khác mô tả SEO.
- Thẻ: 2–4 thẻ đúng chủ đề; danh mục: một.

## Checklist trước khi đăng

- [ ] Mở đầu bằng tình huống cụ thể, có mục "Trong bài này".
- [ ] Mỗi H2 là một phát hiện hoặc quyết định.
- [ ] Có ít nhất một con số đo được hoặc một dấu vết thất bại thật.
- [ ] Có mục "Điều rút ra" và "Nếu làm lại".
- [ ] Hình có `title` (chú thích) và `alt`; không trùng ảnh bìa.
- [ ] Code khớp repo; link tham khảo đã mở thử.
- [ ] Có bản dịch và đã liên kết.
