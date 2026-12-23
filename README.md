# bepthucduong.org — Chuyên trang Thực Dưỡng Phòng Bệnh

Chuyên trang kiến thức ăn uống thực dưỡng phòng bệnh mạn tính: giải thích thực phẩm, dược thảo và công thức theo Âm Dương, Ngũ Hành, trích dẫn y văn cổ và đối chiếu bằng chứng y học hiện đại.

## Quy ước triển khai cố định
- **Tên Cloudflare Worker**: `bepthucduong-org` (không đổi tên sau khi tạo để tránh mất secrets)
- **Tên miền chính thức**: `https://bepthucduong.org`
- **Kiến trúc lõi**: Một ứng dụng Hono duy nhất (`core/` + `adapters/memory` cho phát triển cục bộ + `adapters/d1` cho Cloudflare Worker/D1/KV/R2)

## Lệnh vận hành
```bash
npm ci
npm run typecheck
npm test
npm run build
npm run dev
```

## Nạp cơ sở dữ liệu Cloudflare D1 (`bepthucduong-db`)
Các tệp SQL chuẩn schema `migrations/0001_init.sql` (dùng `INSERT OR IGNORE`, không ghi đè dữ liệu cũ):
- `seed/bootstrap.sql`: Cấu hình hệ thống & thẻ SEO/GEO mặc định.
- `seed/curated-books-seed.sql`: 4 nguồn sách bản quyền, 18 đơn vị tri thức lõi và 3 bài viết trụ cột (mặc định trạng thái `review` chờ duyệt trong `/admin`).
- `seed/curated-foods-recipes-seed.sql`: 10 thực phẩm nền, 5 nhóm phòng bệnh chủ động và 15 công thức thực dưỡng nhiệt đới (chạy sau `curated-books-seed.sql`).
- `seed/sample-content.sql`: Bộ dữ liệu Đợt 1 đầy đủ (kèm chỉ mục FTS5 không xoá dữ liệu cũ).

```bash
npm run d1:migrate:remote
npm run d1:seed:bootstrap
npm run d1:seed:books
npm run d1:seed:foods-recipes
# Tuỳ chọn nạp thêm dữ liệu Đợt 1:
npm run d1:seed:wave1
```

Sau khi nạp dữ liệu vào D1, mở `/admin` và bấm **Dựng lại chỉ mục FTS5** để cập nhật tìm kiếm toàn văn không dấu.

## Biến môi trường & Secrets
- `GEMINI_API_KEY`: Khoá API dùng phía máy chủ cho trợ lý biên tập AI.
- `ADMIN_TOKEN`: Token quản trị (chỉ giữ trong bộ nhớ React, kiểm soát giới hạn thử sai theo IP).
- `AI_DAILY_LIMIT`: Hạn mức gọi AI biên tập theo ngày (mặc định `20`).

## CI/CD từ GitHub sang Cloudflare
- **Deploy tự động**: Cloudflare Workers Builds kết nối trực tiếp GitHub sẽ tự chạy `npm run build` và `npx wrangler deploy` mỗi khi push lên nhánh `main`.
- **Kiểm định CI trên GitHub**: Workflow `.github/workflows/deploy.yml` chạy `typecheck`, `test` và `build` trên mỗi push/PR mà không deploy trùng. Khi cần chạy D1 migration hoặc nạp 3 bộ seed chuẩn từ xa, có thể kích hoạt thủ công ở tab **Actions → Run workflow**.
