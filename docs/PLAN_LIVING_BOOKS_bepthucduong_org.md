# PLAN: Hệ thống Thư viện Tài liệu Động ("Living Books") — `bepthucduong.org`

**Mục tiêu:** Xây dựng thư viện tải miễn phí các cuốn cẩm nang nấu ăn và phòng bệnh chuyên biệt tổng hợp từ 4 sách nền tảng của dự án. **Không đóng gói `.pdf` cứng.** Mỗi khi người đọc bấm tải hoặc mở bản in, backend Hono trên Cloudflare Worker tự động tổng hợp dữ liệu mới nhất từ D1 (`articles`, `recipes`, `foods`, `conditions`, `sources`), sinh mã phiên bản (`SHA-256 content_hash`), cache vào KV 24 giờ và chỉ biên dịch lại khi nội dung kho dữ liệu thay đổi.

## 1. Bối cảnh & ràng buộc bất biến

- **Repository:** `https://github.com/duyhungcrypto2026-gif/bepthucduong_org` (nhánh `main`).
- **Cloudflare Worker:** giữ nguyên tên `bepthucduong-org` (bindings: D1 `DB` / `bepthucduong-db`, KV `CACHE`, R2 `MEDIA` / `bepthucduong-media`, biến `APP_URL`, `AI_DAILY_LIMIT`).
- **Kiến trúc hiện có:** một ứng dụng Hono duy nhất trong `core/` với 2 adapter (`adapters/d1` cho production, `adapters/memory` cho dev/test cục bộ).
- **Quy tắc database:** thay đổi schema bắt buộc tạo **migration mới** (`migrations/0002_living_books.sql`), không sửa `migrations/0001_init.sql`. Dữ liệu seed chỉ dùng `INSERT OR IGNORE`, tuyệt đối không dùng `INSERT OR REPLACE` hoặc `DELETE FROM search_index_fts;` trên production.
- **Quy tắc an toàn YMYL & bản quyền:**
  - Chỉ tổng hợp bài viết `articles.status = 'published'`; không để lọt bài `draft`/`review`.
  - Mọi cẩm nang bắt buộc hiển thị `who_should_avoid`, `red_flags` và dòng khuyến cáo: *"Tài liệu chỉ phục vụ mục đích giáo dục dinh dưỡng và phòng bệnh chủ động, không thay thế chẩn đoán hay điều trị y khoa. Thực phẩm bảo vệ sức khỏe không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh."*
  - Không đưa vào bất kỳ tuyên bố chữa khỏi bệnh, ngưng thuốc, ngưng insulin, hoặc khẳng định Canh Dưỡng Sinh chữa HIV/viêm gan/ung thư.
  - 4 sách nguồn đều có `licence_status = 'copyrighted'`: chỉ tóm lược/diễn giải có ghi nguồn.
- **Bảo mật:** không lộ `ADMIN_TOKEN` hoặc `GEMINI_API_KEY` ở client; thoát HTML (`escapeHtml`) toàn bộ nội dung khi sinh Print-Ready HTML để chống XSS.

## 2. Bản đồ tệp cần tạo mới & chỉnh sửa

### Tệp tạo mới
1. `migrations/0002_living_books.sql` — sao chép từ `migrations_0002_living_books.sql` (tạo bảng `guides`, `guide_snapshots`, index và seed 5 cẩm nang chuyên biệt).
2. `core/guides/livingBookCompiler.ts` — sao chép từ `worker_livingBookCompiler.ts` (bộ tổng hợp thuần Web API `crypto.subtle`, hỗ trợ D1 + KV cache, xuất Markdown `.md` và Print-Ready HTML khổ A4).
3. `src/pages/GuidesLibraryPage.tsx` — trang `/tai-lieu-mien-phi` và xem trước `/tai-lieu-mien-phi/:slug`.

### Tệp chỉnh sửa
1. `adapters/d1/repository.ts` (và `adapters/d1/types.ts`) — bổ sung các hàm truy vấn `listPublishedGuides()`, `getGuideBySlug(slug)`, `incrementGuideDownloadCount(slug)`, `updateGuide(id, patch)`.
2. `adapters/memory/repository.ts` — bổ sung bản mock in-memory tương đương cho 5 cẩm nang để `npm run dev` và `npm test` chạy mượt không cần D1 thật.
3. `core/http/app.ts` — gắn các route API mới (mục 4).
4. `src/lib/api.ts` — thêm client functions `getGuides()`, `getGuideDetail(slug)`, `getGuideDownloadUrl(slug, format)`.
5. `src/App.tsx` — thêm route `/tai-lieu-mien-phi` và `/tai-lieu-mien-phi/:slug`, cập nhật menu điều hướng.
6. `src/pages/ConditionsArticlesPage.tsx` — đặt CTA cuối bài viết `/bai-viet/:slug` dẫn về `/tai-lieu-mien-phi` (cùng `/cong-cu` và `/cong-thuc`).
7. `seed/bootstrap.sql` (tùy chọn) — thêm dòng `seo_geo_metadata` cho `/tai-lieu-mien-phi` (`noindex = 0`).
8. `tests/api.contract.test.ts` — thêm kiểm thử hợp đồng cho `/api/guides` và `/api/guides/:slug/download`.

## 3. Cấu trúc dữ liệu D1 (`migrations/0002_living_books.sql`)

| Bảng | Vai trò | Các cột cốt lõi |
|---|---|---|
| `guides` | Định nghĩa từng cuốn sách/cẩm nang động | `id`, `slug UNIQUE`, `title`, `subtitle`, `condition_slug`, `audience`, `intro_markdown`, `kitchen_checklist_json`, `rules_json`, `who_should_avoid`, `disclaimer`, `status` (`draft`/`published`), `version_tag`, `last_content_hash`, `last_compiled_at`, `download_count`, `reviewed_by`, `reviewed_at` |
| `guide_snapshots` | Lịch sử các phiên bản đã từng sinh | `id`, `guide_id FK -> guides(id)`, `content_hash`, `version_tag`, `article_count`, `recipe_count`, `food_count`, `ku_count`, `r2_pdf_key`, `created_at` (`UNIQUE(guide_id, content_hash)`) |

**5 cẩm nang mặc định được seed sẵn:**
1. `cam-nang-gan-nhiem-mo-chuyen-hoa` — Gan Khỏe & Cân Bằng Chuyển Hóa (`condition_slug`: `roi-loan-chuyen-hoa`)
2. `cam-nang-kiem-soat-huyet-ap-natri` — Bếp Thực Dưỡng Nhạt: Kiểm Soát Huyết Áp & Natri (`condition_slug`: `tang-huyet-ap`)
3. `cam-nang-duong-huyet-tieu-duong` — Ổn Định Đường Huyết & Phòng Ngừa Tiểu Đường Tuýp 2 (`condition_slug`: `phong-ngua-tieu-duong-type-2`)
4. `cam-nang-giam-viem-xuong-khop` — Giảm Viêm Nền & Chăm Sóc Xương Khớp (`condition_slug`: `viem-khop-va-gout`)
5. `cam-nang-phong-benh-chu-dong` — Thoát Trạng Thái Giả Khỏe Mạnh & Phòng Bệnh Chủ Động (`condition_slug`: `phong-benh-chu-dong`)

**Cơ chế tự cập nhật trong `rules_json`:**
```json
{
  "include_articles_by_condition": true,
  "include_foods_categories": ["ngũ cốc nguyên cám", "đậu hạt", "đạm thực vật", "rau củ"],
  "include_recipe_slugs": ["com-gao-lut-ngam-mem", "sup-miso-wakame-rau-cu"],
  "max_articles": 20,
  "max_recipes": 25
}
```
Khi có bài viết mới trùng `condition_slug` được chuyển sang `status = 'published'`, hoặc công thức/thực phẩm được cập nhật `updated_at`, lần tải tiếp theo sẽ tự động sinh `content_hash` mới và cập nhật nội dung sách.

## 4. Hợp đồng API (Hono — `core/http/app.ts`)

1. **`GET /api/guides`** *(Public)*
   - Trả về danh sách các cẩm nang `status = 'published'`:
     ```json
     {
       "guides": [
         {
           "id": "guide_gan_chuyen_hoa",
           "slug": "cam-nang-gan-nhiem-mo-chuyen-hoa",
           "title": "Cẩm Nang Bếp Thực Dưỡng: Gan Khỏe & Cân Bằng Chuyển Hóa",
           "subtitle": "...",
           "condition_slug": "roi-loan-chuyen-hoa",
           "audience": "...",
           "who_should_avoid": "...",
           "version_tag": "v2026.12.23-a4f9c1",
           "last_compiled_at": "2026-12-23T08:00:00.000Z",
           "download_count": 0
         }
       ]
     }
     ```
2. **`GET /api/guides/:slug`** *(Public)*
   - Gọi `compileLivingGuide(...)`, trả JSON chi tiết kèm `counts` (`articles`, `recipes`, `foods`, `sources`), `versionTag`, `contentHash`, `markdown` (dùng cho trang xem trước `/tai-lieu-mien-phi/:slug`).
   - Trả `404` nếu không tồn tại hoặc `status !== 'published'`.
3. **`GET /api/guides/:slug/download?format=print|md`** *(Public)*
   - Nếu `format=md`:
     - `Content-Type: text/markdown; charset=utf-8`
     - `Content-Disposition: attachment; filename="<slug>-<versionTag>.md"`
     - `X-Guide-Version: <versionTag>`
     - `X-Guide-Cache: HIT | MISS`
   - Nếu `format=print` (mặc định):
     - `Content-Type: text/html; charset=utf-8`
     - `X-Guide-Version: <versionTag>`
     - `X-Guide-Cache: HIT | MISS`
     - Hiển thị thanh nút *"Lưu thành PDF / In A4"* (`window.print()`) tự ẩn khi in (`@media print`).
   - Tăng `download_count` bất đồng bộ bằng `c.executionCtx.waitUntil(...)` khi chạy trên Cloudflare Worker.
4. **`GET /api/admin/guides` & `PATCH /api/admin/guides/:id`** *(Admin — yêu cầu `ADMIN_TOKEN`)*
   - Cho phép chỉnh `title`, `subtitle`, `intro_markdown`, `rules_json`, `kitchen_checklist_json`, `who_should_avoid`, `status`, `reviewed_by`, `reviewed_at` và ghi log vào `cms_audit_logs`.

## 5. Thiết kế giao diện & luồng chuyển đổi (`src/pages/GuidesLibraryPage.tsx`)

- **Trang `/tai-lieu-mien-phi`:**
  - Header giải thích ngắn: *"Tài liệu sống — luôn tự động cập nhật bài viết và công thức mới nhất từ bepthucduong.org khi bạn tải về."*
  - Bộ lọc nhanh theo chủ đề (`Tất cả`, `Gan & Chuyển hóa`, `Huyết áp & Natri`, `Đường huyết`, `Xương khớp`, `Phòng bệnh chủ động`).
  - Grid thẻ cẩm nang sạch sẽ (giữ hệ màu xanh rêu/kem tự nhiên của site): hiển thị tiêu đề, đối tượng, nhãn phiên bản (`version_tag`), cảnh báo `who_should_avoid`, số lượt tải và **3 nút hành động**:
    - **Đọc trực tuyến** (`/tai-lieu-mien-phi/:slug`)
    - **Lưu PDF (A4)** (mở `/api/guides/:slug/download?format=print` ở tab mới)
    - **Tải Markdown (.md)** (`/api/guides/:slug/download?format=md`)
- **Trang `/tai-lieu-mien-phi/:slug`:**
  - Hiển thị đầy đủ nội dung mới nhất + nút tải PDF/MD cố định dễ bấm trên mobile.
  - Khối **CTA mềm** ở cuối: gợi ý làm quiz `/cong-cu` để cá nhân hóa món ăn hợp thể trạng, kèm liên kết sang `/thu-vien` và `/cong-thuc`.

## 6. Tiêu chí nghiệm thu (Acceptance Criteria) & kiểm thử

1. **Migration & Seed:** chạy `migrations/0002_living_books.sql` 2 lần liên tiếp không lỗi (`INSERT OR IGNORE`), đủ 5 dòng trong bảng `guides`.
2. **Kiểm tra tự cập nhật động:**
   - Tải lần 1 cẩm nang `cam-nang-gan-nhiem-mo-chuyen-hoa` → ghi nhận `X-Guide-Version` và `X-Guide-Cache: MISS`.
   - Tải lần 2 ngay sau đó → `X-Guide-Cache: HIT`, cùng `X-Guide-Version`.
   - Cập nhật 1 bài viết `status = 'published'` có `condition_slug = 'roi-loan-chuyen-hoa'` → tải lại → `X-Guide-Version` đổi mới, nội dung bài viết mới xuất hiện trong bản tải.
3. **An toàn YMYL:** tạo 1 bài `status = 'draft'` cùng `condition_slug` → xác nhận **không** xuất hiện trong tài liệu tải về.
4. **Build & CI:** `npm run typecheck`, `npm test`, `npm run build` đều xanh (exit code `0`).

## 7. Lệnh triển khai Cloudflare D1 (sau khi điền D1/KV ID thật trong `wrangler.jsonc`)

```bash
npx wrangler d1 migrations apply bepthucduong-db --remote
npx wrangler d1 execute bepthucduong-db --remote --file=seed/01_bepthucduong_sources_ku_articles.sql
npx wrangler d1 execute bepthucduong-db --remote --file=seed/02_bepthucduong_foods_conditions_recipes.sql
npm run typecheck && npm test && npm run build
npx wrangler deploy
```

## 8. Prompt tổng lực dán thẳng vào Google AI Studio

> Hãy tích hợp trọn vẹn tính năng **Thư viện Tài liệu Động ("Living Books")** theo kế hoạch chi tiết trong tệp `PLAN_LIVING_BOOKS_bepthucduong_org.md` (cùng 2 file đính kèm `migrations_0002_living_books.sql` và `worker_livingBookCompiler.ts`):
> 1. Tạo `migrations/0002_living_books.sql` và `core/guides/livingBookCompiler.ts` đúng nội dung đính kèm (giữ nguyên tên Worker `bepthucduong-org` và không sửa `migrations/0001_init.sql`).
> 2. Cập nhật `adapters/d1/repository.ts`, `adapters/memory/repository.ts` và `core/http/app.ts` để mở các endpoint `GET /api/guides`, `GET /api/guides/:slug`, `GET /api/guides/:slug/download?format=print|md`, và admin `GET/PATCH /api/admin/guides` (dùng `ADMIN_TOKEN`). Đảm bảo chỉ đưa `articles.status = 'published'` vào sách.
> 3. Tạo trang `src/pages/GuidesLibraryPage.tsx`, thêm client calls vào `src/lib/api.ts`, đăng ký route `/tai-lieu-mien-phi` và `/tai-lieu-mien-phi/:slug` trong `src/App.tsx`, đồng thời gắn CTA dẫn về `/tai-lieu-mien-phi` từ `/bai-viet/:slug`.
> 4. Thêm kiểm thử hợp đồng trong `tests/api.contract.test.ts` (kiểm tra cache hit/miss, chặn bài `draft`, xuất đúng `print`/`md`), rồi chạy `npm run typecheck`, `npm test`, `npm run build` để đảm bảo pass 100%.
