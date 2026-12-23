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

## Tự động deploy lên Cloudflare khi push GitHub
Workflow `.github/workflows/deploy.yml` tự động chạy kiểm tra (`typecheck`, `test`, `build`) và deploy Worker `bepthucduong-org` mỗi khi push lên nhánh `main` (tự động chạy `d1 migrations apply` ngay khi `d1_databases` được bỏ comment trong `wrangler.jsonc`).

Cài 2 Secrets trong GitHub Repo → **Settings → Secrets and variables → Actions**:
- `CLOUDFLARE_API_TOKEN`: API Token có quyền *Edit Cloudflare Workers* và *D1:Edit*.
- `CLOUDFLARE_ACCOUNT_ID`: Account ID trên Cloudflare Dashboard.

Ngoài ra, bạn có thể chạy thủ công workflow từ tab **Actions → Run workflow** và tích chọn `run_curated_seeds` để nạp 3 tệp seed chuẩn lên D1 từ xa.
