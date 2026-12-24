-- Bootstrap configuration only (no unverified medical content).
-- Uses INSERT OR IGNORE so re-running never overwrites modified settings.

INSERT OR IGNORE INTO site_settings (key, value) VALUES
  ('site_name', 'Bếp Thực Dưỡng'),
  ('site_domain', 'bepthucduong.org'),
  ('ai_daily_limit', '20'),
  ('ymyl_strict_mode', 'true');

INSERT OR IGNORE INTO seo_geo_metadata (path, title, description, canonical_url, noindex, schema_type) VALUES
  ('/', 'Bếp Thực Dưỡng — Chuyên trang Thực Dưỡng Phòng Bệnh', 'Kiến thức ăn uống thực dưỡng phòng bệnh mạn tính theo Âm Dương, Ngũ Hành, trích dẫn y văn cổ và đối chiếu y học hiện đại.', 'https://bepthucduong.org/', 0, 'WebSite'),
  ('/thu-vien', 'Thư viện Thực phẩm & Dược thảo — Bếp Thực Dưỡng', 'Tra cứu tính vị, thang Âm Dương, Ngũ Hành, mùa vụ, cảnh báo và bằng chứng hiện đại của thực phẩm và dược thảo.', 'https://bepthucduong.org/thu-vien', 0, 'CollectionPage'),
  ('/cong-thuc', 'Công thức Thực Dưỡng — Bếp Thực Dưỡng', 'Các món ăn cân bằng Âm Dương, Ngũ Hành kèm lưu ý đối tượng cần thận trọng và đối chiếu dinh dưỡng hiện đại.', 'https://bepthucduong.org/cong-thuc', 0, 'CollectionPage'),
  ('/y-van-co', 'Kho Tri Thức Y Văn Cổ — Bếp Thực Dưỡng', 'Dòng thời gian và tóm lược tư tưởng ẩm thực dưỡng sinh từ Hoàng Đế Nội Kinh, Tuệ Tĩnh, Hải Thượng Lãng Ông đến Ohsawa.', 'https://bepthucduong.org/y-van-co', 0, 'CollectionPage'),
  ('/phong-benh', 'Phòng Bệnh Mạn Tính Bằng Ăn Uống — Bếp Thực Dưỡng', 'Phân tích ba lớp: Y văn cổ, Thực hành thực dưỡng và Bằng chứng y học hiện đại kèm dấu hiệu cần đi khám.', 'https://bepthucduong.org/phong-benh', 0, 'CollectionPage'),
  ('/tai-lieu-mien-phi', 'Thư viện Tài liệu Động Miễn Phí — Bếp Thực Dưỡng', 'Tải miễn phí và đọc trực tuyến các cẩm nang thực dưỡng phòng bệnh tự động cập nhật bài viết, thực phẩm và công thức mới nhất.', 'https://bepthucduong.org/tai-lieu-mien-phi', 0, 'CollectionPage'),
  ('/admin', 'Quản trị biên tập — Bếp Thực Dưỡng', 'Khu vực quản trị nội bộ.', 'https://bepthucduong.org/admin', 1, 'WebPage');
