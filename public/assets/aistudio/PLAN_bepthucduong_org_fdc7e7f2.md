# PLAN XÂY DỰNG bepthucduong.org — Chuyên trang Thực Dưỡng Phòng Bệnh

Ngày lập: 2026-12-23 · Dành cho: AI Studio quản lý dự án · Nền tảng: tái dùng kiến trúc chualanh.net (React + Vite, Cloudflare Worker, D1, KV, R2)

> Lưu ý đọc trước: đây là kế hoạch, chưa có mã nào được chạy. Phần kiến trúc dựa trên những gì mình đã đọc và chạy được ở repo chualanh_net (typecheck, build, test đạt ở commit `d368b13`). Mọi con số về nội dung y học và bản quyền ở mục 3 cần người có chuyên môn xác nhận trước khi xuất bản.

## 1. Mục tiêu và nguyên tắc

**Mục tiêu:** một chuyên trang kiến thức ăn uống thực dưỡng để phòng bệnh mạn tính, nâng sức đề kháng, chủ động phòng bệnh từ xa. Nguồn cảm hứng: Ohsawa, Tuệ Tĩnh, Hải Thượng Lãng Ông, các danh y Trung Hoa. Triết lý: "Thức ăn là thuốc", giải thích món ăn theo Âm Dương, Ngũ Hành, đối chiếu y học hiện đại.

**Bốn nguyên tắc không được phá:**
1. **Mọi tri thức đều có nguồn.** Mỗi mục phải gắn được về một nguồn cổ hoặc một nguồn hiện đại. Không có nguồn thì không xuất bản.
2. **Phân biệt ba lớp thông tin, luôn gắn nhãn:** (a) *Theo y văn cổ* (b) *Theo thực hành thực dưỡng* (c) *Bằng chứng y học hiện đại*. Không được trộn lẫn để người đọc tưởng a và b là bằng chứng lâm sàng.
3. **Phòng bệnh, không chữa bệnh.** Không viết "chữa khỏi", "điều trị", "thay thuốc". Không khuyên bỏ thuốc hay bỏ điều trị.
4. **An toàn trước, hấp dẫn sau.** Xem mục 3.

## 2. Kiến trúc (tái dùng từ chualanh.net, đã sửa các điểm yếu mình tìm thấy)

| Lớp | Lựa chọn | Lý do |
|---|---|---|
| Giao diện | React 19 + Vite + Tailwind 4 | Giống chualanh.net |
| Backend | Một Worker duy nhất (Hono) | Chualanh_net từng có hai backend song song (Express giả lập và Worker) nên lệch API. Lần này chỉ một lõi. |
| Cấu trúc mã | `core/<module>` (domain, application) + `adapters/d1` + `adapters/memory` | Dev server dùng adapter bộ nhớ, production dùng D1. Cùng một use case. |
| Dữ liệu | D1 + migrations (không dùng `INSERT OR REPLACE` cho dữ liệu thật) | Seed chạy lại không được ghi đè nội dung đã sửa. |
| Tìm kiếm | D1 FTS5, hàm `reindexEntity` gọi mỗi lần ghi, nút "Dựng lại chỉ mục" | Chualanh_net từng quên nạp bảng FTS. |
| Cache | KV (cache-aside), xoá khoá khi ghi | |
| Ảnh | R2, kiểm tra magic byte khi tải | |
| SEO/GEO | `HTMLRewriter` đọc meta từ D1; `sitemap.xml`, `robots.txt`, `llms.txt`; JSON-LD `Article`, `Recipe`, `FAQPage`, `BreadcrumbList` | Không bịa `Offer`/`InStock`. |
| Quản trị | `ADMIN_TOKEN` trong secret, token chỉ giữ trong bộ nhớ React, giới hạn dò token theo IP | |
| CI | Node 22, commit `package-lock.json`, `typecheck`, `test`, `build`, áp migration rồi `wrangler deploy` | Chualanh_net từng thiếu lockfile nên `npm ci` lỗi. |
| Tên miền | Chốt tên Worker và domain một lần, ghi vào README | Đổi tên Worker tạo Worker mới, mất secret. |

Cảnh báo domain: mình thấy bạn nhắc cả `bepthucduong.com` (đang trả 503) và `bepthucduong.org`. Plan này chỉ dùng `.org`. Nếu `.com` từng có nội dung, cân nhắc 301 sang `.org` sau khi dựng xong.

## 3. An toàn nội dung sức khỏe (đọc kỹ, đây là phần rủi ro nhất)

Đây là nội dung sức khỏe (YMYL). Có ba rủi ro cụ thể với đề tài này:

1. **Chế độ ăn gạo lứt cực đoan.** Chế độ "Ăn gạo lứt số 7" (chỉ ngũ cốc) của Ohsawa từng bị các cơ quan y tế phương Tây cảnh báo vì có thể gây thiếu dinh dưỡng nặng, và đã có báo cáo ca nguy kịch. Trang không được cổ vũ chế độ này. Nội dung về Ohsawa phải trình bày như *lịch sử và triết lý*, kèm cảnh báo, không như phác đồ.
2. **Bỏ thuốc.** Người bệnh mạn tính (tiểu đường, huyết áp, tim mạch, ung thư) có thể đọc "thức ăn là thuốc" rồi bỏ điều trị. Mọi bài liên quan phải có khung cảnh báo cố định và không có câu nào gợi ý bỏ thuốc.
3. **Dược thảo.** Nhiều vị thuốc cổ có độc tính hoặc tương tác thuốc. Dược thảo chỉ vào danh mục khi có cột `risk_level` và ghi chú chống chỉ định (thai kỳ, cho con bú, trẻ em, suy gan/thận, thuốc chống đông…).

**Cơ chế bắt buộc trong sản phẩm:**
- Bộ lọc YMYL chạy trước khi lưu, chuẩn hoá chuỗi (NFC, khoảng trắng, "100 %" → "100%") rồi so danh sách cấm: "chữa khỏi", "trị dứt điểm", "thay thế thuốc", "ngừng thuốc", "ung thư… khỏi"…
- Duyệt bài AI không đạt YMYL trả 409; muốn vượt phải nhập lý do và ghi nhật ký.
- Khung cảnh báo cố định ở mọi trang công thức và bài bệnh lý.
- Mỗi bài có trường "Người rà soát" và ngày rà soát. Chưa có người rà soát thì không xuất bản. Khuyến nghị có bác sĩ hoặc dược sĩ rà soát phần đối chiếu y học hiện đại.
- Trang tĩnh: Giới thiệu Ban biên tập, Quy trình biên tập, Miễn trừ trách nhiệm, Chính sách riêng tư, Liên hệ.

## 4. Bản quyền nguồn tri thức (quan trọng cho "kho tri thức")

Bạn định "sưu tập sách nấu ăn, bài thuốc". Cần tách bạch:

| Loại nguồn | Tình trạng (cần xác nhận lại) | Cách dùng |
|---|---|---|
| Nguyên tác cổ: Hoàng Đế Nội Kinh, Thương Hàn Luận, Bản Thảo Cương Mục (Lý Thời Trân), Thiên Kim Phương (Tôn Tư Mạc), Nam Dược Thần Hiệu (Tuệ Tĩnh), Hải Thượng Y Tông Tâm Lĩnh (Hải Thượng Lãng Ông, tức Lê Hữu Trác) | Nguyên văn chữ Hán thường thuộc phạm vi công cộng | Có thể trích nguyên văn ngắn kèm nguồn |
| **Bản dịch tiếng Việt hiện đại** của các sách trên | Dịch giả thường còn bản quyền | Không chép. Tự đọc rồi diễn đạt lại, ghi nguồn và số trang |
| Sách của Ohsawa và các thầy thực dưỡng đời sau | Ohsawa mất năm 1966; nhiều nước tính bản quyền đến 70 năm sau khi tác giả mất, nên khả năng cao vẫn còn bản quyền (cần xác nhận theo luật Việt Nam) | Không chép. Chỉ tóm tắt ý, trích ngắn có nguồn, diễn đạt lại |
| Sách nấu ăn hiện đại, công thức của người khác | Có bản quyền ở phần diễn đạt | Tự viết công thức của mình (nguyên liệu và kỹ thuật chung thì dùng được), ghi "lấy cảm hứng từ" |
| Bài báo y học hiện đại | Tuỳ tạp chí | Dẫn nguồn (tên, năm, DOI/PMID); tự viết lại phần diễn giải |

Quy tắc: bảng `sources` bắt buộc có `licence_status`; bài có nguồn `unknown` hoặc `copyrighted` không được trích dài. Công cụ AI chỉ được dùng ghi chú tóm tắt do bạn nhập, không nạp nguyên văn sách có bản quyền.

## 5. Mô hình dữ liệu (migration `0001`)

Bảng chính (rút gọn, AI Studio tự đặt kiểu cột):

- `sources` — id, loại (`classic`, `modern_book`, `journal`, `web`), tên, tác giả, năm, triều đại/giai đoạn, `licence_status`, ghi chú, URL
- `knowledge_units` — id, tiêu đề, tóm tắt (tự viết), `layer` (`classic` | `practice` | `modern`), `source_id`, vị trí (chương/trang), `reviewed_by`, `reviewed_at`
- `foods` — id, slug, tên, tên khoa học, nhóm (ngũ cốc, rau, đậu, hải sản…), `yin_yang_score` (thang −5…+5 theo cách bạn định nghĩa), `nature` (hàn/lương/bình/ôn/nhiệt), `flavors` (ngũ vị), `five_element` (mộc/hỏa/thổ/kim/thủy), `organs` (tạng phủ), `season`, `nutrition_json`, `cautions`, `modern_evidence_note`
- `herbs` — như `foods` cộng `risk_level`, `contraindications`, `drug_interactions`, `max_dose_note`
- `recipes` — id, slug, tên, khẩu phần, thời gian, `ingredients_json` (tham chiếu `foods`), `steps_json`, `yin_yang_note`, `five_element_balance`, `cooking_method` (hầm, hấp, rang… có tính âm dương), `who_should_avoid`, `season`
- `conditions` — bệnh mạn tính (tăng huyết áp, tiểu đường type 2, mỡ máu, thoái hoá khớp…) với `evidence_summary`, `diet_principles`, `red_flags` (khi nào phải đi khám)
- `articles` — bài viết, trạng thái (`draft`, `review`, `published`), `ymyl_check_passed`, `reviewed_by`, `reviewed_at`
- `article_sources` — liên kết bài ↔ nguồn
- `seo_geo_metadata`, `search_index_fts`, `cms_audit_logs`, `ai_jobs`, `ai_job_step_logs`, `media_assets`
- `quiz_questions`, `quiz_results` (không lưu danh tính; xem mục 9)

## 6. Các tính năng công khai

1. **Thư viện thực phẩm / dược thảo** — thẻ có huy hiệu Âm Dương, Ngũ Hành, tính vị, mùa, cảnh báo.
2. **Công thức nấu ăn** — bộ lọc theo mùa, theo tạng phủ, theo mục tiêu (tiêu hoá, huyết áp…), theo người không nên dùng. Mỗi công thức có khối "Vì sao món này cân bằng" (âm dương, ngũ hành) và khối "Bằng chứng hiện đại".
3. **Kho tri thức nguồn cổ** — mỗi danh y một trang tiểu sử, danh sách sách, các ý chính (đã diễn đạt lại) có trích dẫn; dòng thời gian từ Nội Kinh đến Ohsawa.
4. **Bài viết phòng bệnh mạn tính** — mỗi bài có ba khối: *Y văn cổ nói gì*, *Thực hành thực dưỡng*, *Y học hiện đại nói gì*; cuối bài là "Dấu hiệu cần đi khám".
5. **Công cụ tương tác:** Quiz "thiên hướng thể trạng" (chỉ để tham khảo, không chẩn đoán); Gợi ý thực đơn theo mùa/tiết khí; Bộ lọc "món hợp khẩu vị và mục tiêu".
6. **Tìm kiếm** FTS5 hỗ trợ không dấu.
7. **Chia sẻ và in** công thức (khổ A4, kèm cảnh báo).

Lưu ý về quiz thể trạng: các bảng tự đánh giá "thể hàn/thể nhiệt" trong Đông y không phải công cụ chẩn đoán đã được kiểm chứng. Ghi rõ điều này trên trang.

## 7. Khu quản trị

Màn hình: Tổng quan, Bài viết, Công thức, Thực phẩm, Dược thảo, Bệnh lý, Nguồn và kho tri thức, SEO/GEO, Ảnh, AI, Nhật ký.
- Form công thức bắt buộc điền `who_should_avoid` và chọn ít nhất một nguồn.
- Nút xuất bản bị khoá nếu thiếu người rà soát hoặc YMYL không đạt.
- AI chỉ chạy từ `knowledge_units` bạn đã nhập, tạo bản nháp ở trạng thái `review`, **không bao giờ tự xuất bản**. Hạn mức gọi mô hình theo ngày; job kẹt quá 10 phút chuyển `failed`.

## 8. Lộ trình (mỗi bước phải deploy và kiểm được trước khi sang bước sau)

| Bước | Nội dung | Nghiệm thu |
|---|---|---|
| 0 | Repo, `wrangler.jsonc`, D1/KV/R2, secrets, CI, `package-lock.json`, trang "Đang xây dựng" có noindex | `npm ci` sạch, CI xanh, Worker chạy trên `.org` |
| 1 | Migration + seed khởi tạo (không seed nội dung y học giả); adapters; API đọc | Test hợp đồng: mỗi đường dẫn client gọi có route Worker |
| 2 | Giao diện công khai: trang chủ, thư viện, công thức, bài, 404 thật, trang niềm tin | Lighthouse SEO 100 trên bản đã deploy |
| 3 | SEO/GEO: meta từ D1, JSON-LD, sitemap, `llms.txt`, noindex `/admin` | `curl` ra đúng JSON-LD từng trang |
| 4 | Admin CMS + API ghi: bộ lọc YMYL, audit log, reindex FTS, rate limit, upload kiểm magic byte | Ghi không token trả 401; dò sai 11 lần trả 429 |
| 5 | Nhập nội dung đợt 1 (30 thực phẩm, 15 công thức, 5 bài, 5 danh y) bằng tay hoặc CMS | Mọi mục có nguồn và người rà soát |
| 6 | AI trợ lý biên tập có chặn YMYL và hạn mức | Duyệt bài YMYL không đạt trả 409 |
| 7 | Công cụ tương tác (quiz, thực đơn mùa) | Có dòng miễn trừ, không lưu danh tính |
| 8 | PWA, tối ưu ảnh/phông chữ, giám sát, sao lưu D1 | Rollback thử được |

Việc cần bạn tự làm: quyết định tên Worker; tạo API token Cloudflare và GitHub Secrets; đặt `ADMIN_TOKEN`; tìm người có chuyên môn (bác sĩ hoặc dược sĩ, và người am hiểu Hán Nôm) để rà soát.

## 9. Riêng tư

- Không thu thập dữ liệu sức khỏe cá nhân. Quiz chạy phía trình duyệt, không gửi lên máy chủ trừ khi người dùng bấm lưu.
- Phân tích lượt truy cập: chỉ dùng số liệu tổng hợp, không cookie quảng cáo.
- Chính sách riêng tư mô tả đúng điều trên.

## 10. Prompt khởi động cho AI Studio (Bước 0–1)

```text
Bạn quản lý dự án bepthucduong.org: chuyên trang kiến thức thực dưỡng phòng bệnh (Âm Dương, Ngũ Hành, đối chiếu y học hiện đại).
Quy tắc: (1) tiếng Việt có dấu trên giao diện, mã và comment bằng tiếng Anh; (2) một Worker duy nhất, lõi core/ + adapters/d1 + adapters/memory, async/await, lỗi nghiệp vụ là lớp riêng, không để lỗi D1 lọt ra HTTP; (3) mọi thay đổi bảng bằng migration mới, không dùng INSERT OR REPLACE cho dữ liệu thật; (4) mọi bài đều có nguồn, người rà soát, nhãn ba lớp (cổ / thực hành / hiện đại); (5) không viết "chữa khỏi", "thay thuốc"; (6) không chép nguyên văn sách còn bản quyền.

Việc 1: tạo cấu trúc repo, wrangler.jsonc (D1, KV, R2, cron), package-lock.json, CI Node 22 (typecheck, test, build, áp migration, deploy). Bỏ xung đột esbuild/vite.
Việc 2: migrations/0001_init.sql theo mục 5 của PLAN, seed/bootstrap.sql chỉ chứa cấu hình, seed/sample-content.sql chỉ dùng local.
Việc 3: API đọc cho foods, herbs, recipes, conditions, articles, sources, search, kèm test hợp đồng.
Đầu ra mỗi việc: danh sách tệp, lệnh chạy, kết quả typecheck/test/build. Không chuyển việc sau khi chưa đạt.
```

## 11. Chưa kiểm chứng

- Bản dựng và chạy của dự án mới: chưa có mã.
- Tình trạng bản quyền của các sách cụ thể ở mục 4 và luật quảng cáo sản phẩm sức khỏe tại Việt Nam: cần người có chuyên môn xác nhận.
- Nội dung y học: không có mục nào trong plan này được rà soát bởi chuyên gia.
