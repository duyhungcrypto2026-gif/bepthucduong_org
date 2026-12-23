-- Local development sample data seed ONLY.
-- Do NOT apply directly to production without specialist medical & legal review.
-- Uses INSERT OR IGNORE to prevent overwriting edited rows.

INSERT OR IGNORE INTO sources (id, type, title, author, year, era, licence_status, notes, url) VALUES
  ('src-noikinh', 'classic', 'Hoàng Đế Nội Kinh (Tố Vấn)', 'Khuyết danh (biên soạn thời Chiến Quốc – Hán)', 'Thế kỷ III–I TCN', 'Chiến Quốc – Tây Hán', 'public_domain', 'Nguyên văn chữ Hán thuộc phạm vi công cộng; phần tiếng Việt là diễn đạt lại của Ban biên tập.', ''),
  ('src-namduoc', 'classic', 'Nam Dược Thần Hiệu', 'Thiền sư Tuệ Tĩnh (Nguyễn Bá Tĩnh)', 'Thế kỷ XIV', 'Nhà Trần', 'public_domain', 'Diễn đạt lại ý chính về nguyên tắc dùng thực phẩm và dược liệu bản địa.', ''),
  ('src-haithuong', 'classic', 'Hải Thượng Y Tông Tâm Lĩnh', 'Hải Thượng Lãng Ông (Lê Hữu Trác)', '1770–1786', 'Lê Trung Hưng', 'public_domain', 'Diễn đạt lại phần Vệ sinh yếu quyết và Nữ công thắng lãm.', ''),
  ('src-ohsawa', 'modern_book', 'Triết lý Thực dưỡng Ohsawa (Tóm lược lịch sử)', 'George Ohsawa (Sakurazawa Nyoichi)', '1950–1965', 'Nhật Bản hiện đại', 'copyrighted', 'Chỉ tóm tắt ý tưởng lịch sử, không sao chép nguyên văn; kèm cảnh báo an toàn dinh dưỡng.', ''),
  ('src-who-diet', 'journal', 'Healthy diet — Fact sheet & Chronic Disease Prevention', 'World Health Organization (WHO)', '2024', 'Y học hiện đại', 'licensed', 'Khuyến nghị dinh dưỡng toàn cầu phòng bệnh không lây nhiễm.', 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet');
