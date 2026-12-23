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

## Biến môi trường & Secrets
- `GEMINI_API_KEY`: Khoá API dùng phía máy chủ cho trợ lý biên tập AI.
- `ADMIN_TOKEN`: Token quản trị (chỉ giữ trong bộ nhớ React, kiểm soát giới hạn thử sai theo IP).
- `AI_DAILY_LIMIT`: Hạn mức gọi AI biên tập theo ngày (mặc định `20`).
