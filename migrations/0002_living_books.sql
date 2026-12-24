-- Migration 0002: Thư viện Tài liệu Động ("Living Books") cho bepthucduong.org
-- Quy tắc bất biến:
--   1. KHÔNG sửa migrations/0001_init.sql.
--   2. Chỉ dùng CREATE TABLE/INDEX IF NOT EXISTS và INSERT OR IGNORE (idempotent 100%).
--   3. Không dùng PRAGMA (Cloudflare D1 remote tự bật foreign keys và từ chối PRAGMA).

CREATE TABLE IF NOT EXISTS guides (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  condition_slug TEXT NOT NULL DEFAULT '',
  audience TEXT NOT NULL DEFAULT '',
  intro_markdown TEXT NOT NULL DEFAULT '',
  kitchen_checklist_json TEXT NOT NULL DEFAULT '[]',
  rules_json TEXT NOT NULL DEFAULT '{}',
  who_should_avoid TEXT NOT NULL DEFAULT '',
  disclaimer TEXT NOT NULL DEFAULT 'Tài liệu chỉ phục vụ mục đích giáo dục dinh dưỡng và phòng bệnh chủ động, không thay thế chẩn đoán hay điều trị y khoa. Thực phẩm bảo vệ sức khỏe không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.',
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  version_tag TEXT NOT NULL DEFAULT 'v1.0.0',
  last_content_hash TEXT NOT NULL DEFAULT '',
  last_compiled_at TEXT NOT NULL DEFAULT '',
  download_count INTEGER NOT NULL DEFAULT 0,
  reviewed_by TEXT NOT NULL DEFAULT 'Ban biên tập Bếp Thực Dưỡng',
  reviewed_at TEXT NOT NULL DEFAULT '2026-12-23',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_guides_status ON guides(status);
CREATE INDEX IF NOT EXISTS idx_guides_condition ON guides(condition_slug);

CREATE TABLE IF NOT EXISTS guide_snapshots (
  id TEXT PRIMARY KEY,
  guide_id TEXT NOT NULL REFERENCES guides(id) ON DELETE CASCADE,
  content_hash TEXT NOT NULL,
  version_tag TEXT NOT NULL,
  article_count INTEGER NOT NULL DEFAULT 0,
  recipe_count INTEGER NOT NULL DEFAULT 0,
  food_count INTEGER NOT NULL DEFAULT 0,
  ku_count INTEGER NOT NULL DEFAULT 0,
  r2_pdf_key TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE(guide_id, content_hash)
);

CREATE INDEX IF NOT EXISTS idx_guide_snapshots_guide ON guide_snapshots(guide_id, created_at DESC);

-- Seed 5 cẩm nang chuyên biệt chuẩn YMYL (chỉ dùng INSERT OR IGNORE)
INSERT OR IGNORE INTO guides (
  id, slug, title, subtitle, condition_slug, audience, intro_markdown,
  kitchen_checklist_json, rules_json, who_should_avoid, disclaimer,
  status, version_tag, reviewed_by, reviewed_at
) VALUES
  (
    'guide_gan_chuyen_hoa',
    'cam-nang-gan-nhiem-mo-chuyen-hoa',
    'Cẩm Nang Bếp Thực Dưỡng: Gan Khỏe & Cân Bằng Chuyển Hóa',
    'Tổng hợp nguyên tắc dinh dưỡng bảo vệ gan, cân bằng chất đạm – tinh bột – chất béo tốt và thực đơn thực dưỡng nhiệt đới an toàn.',
    'roi-loan-chuyen-hoa',
    'Người có nguy cơ gan nhiễm mỡ, mỡ máu cao, thừa mỡ bụng hoặc từng mệt mỏi, sụt cân khi ăn thực dưỡng thiếu đạm.',
    'Gan là trung tâm điều phối chuyển hóa đạm, mỡ và đường của toàn cơ thể. Cuốn cẩm nang động này kết nối góc nhìn cân bằng Âm Dương của y văn cổ với khung bữa ăn thực dưỡng nhiệt đới và cơ chế phục hồi dinh dưỡng hiện đại — tuyệt đối không kiêng đạm cực đoan và không tự ý bỏ thuốc điều trị.',
    '["Ưu tiên khung bữa ăn 50–60% ngũ cốc nguyên cám ngâm mềm, 25–30% rau củ theo mùa, 10–15% đạm sạch và 5% canh/súp nhạt.","Ăn theo thứ tự rau luộc → đạm thực vật/cá nhỏ → tinh bột nguyên cám để làm êm đỉnh đường huyết.","Thay dầu tinh luyện chiên đi chiên lại bằng dầu mè hoặc dầu ô liu ép lạnh dùng ở nhiệt vừa.","Ngưng đồ uống nhiều đường tinh luyện, rượu bia và hạn chế ăn khuya sau 21 giờ."]',
    '{"include_articles_by_condition":true,"include_foods_categories":["ngũ cốc nguyên cám","ngũ cốc","đậu hạt","đạm thực vật","đạm lên men","rau củ","chất béo lành mạnh"],"include_recipe_slugs":["com-gao-lut-ngam-mem","dau-hu-nigari-hap-nam-dong-co","tempeh-ap-chao-sa-nghe","rau-cu-luoc-cham-sot-miso-me","ca-kho-to-nhe-gung-nghe","chao-gao-lut-dau-do-bi-do","canh-cu-sen-hat-sen-nam-dong-co"],"max_articles":20,"max_recipes":25}',
    'Người xơ gan mất bù, men gan tăng cấp tính, suy thận mạn (cần bác sĩ định mức đạm – kali – phospho), phụ nữ mang thai hoặc người đang sụt cân nhanh không áp dụng ăn kiêng hạn chế năng lượng.',
    'Tài liệu chỉ phục vụ mục đích giáo dục dinh dưỡng và phòng bệnh chủ động, không thay thế chẩn đoán hay điều trị y khoa. Thực phẩm bảo vệ sức khỏe không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.',
    'published',
    'v2026.12.23-init',
    'Ban biên tập Bếp Thực Dưỡng',
    '2026-12-23'
  ),
  (
    'guide_huyet_ap_natri',
    'cam-nang-kiem-soat-huyet-ap-natri',
    'Bếp Thực Dưỡng Nhạt: Kiểm Soát Huyết Áp & Natri Cho Khí Hậu Việt Nam',
    'Cách điều chỉnh muối mè tỷ lệ nhạt, pha loãng miso/tamari, uống nước theo quan sát cơ thể và giữ huyết áp ổn định mỗi ngày.',
    'tang-huyet-ap',
    'Người tiền tăng huyết áp, người trung niên – cao tuổi cần giảm mặn và gia đình muốn nấu ăn thanh vị theo khí hậu nóng ẩm.',
    'Nhiều người hiểu nhầm thực dưỡng đồng nghĩa với ăn mặn bằng muối mè 10:1 hay nước tương đậm đặc. Trên thực tế, muối biển tự nhiên vẫn chứa khoảng 95% NaCl. Cuốn cẩm nang này giúp bạn áp dụng nguyên tắc Thân Thổ Bất Nhị để nấu nhạt ngon miệng, bảo vệ thành mạch và thận.',
    '["Hạ dần lượng muối trong 2–3 tuần để vị giác thích nghi; muối mè dùng tỷ lệ nhạt 20:1 đến 35:1 hoặc mè rang không muối.","Pha loãng miso ủ ngắn (6–12 tháng) sau khi tắt bếp và tính chung vào tổng lượng natri dưới 5g muối/ngày.","Tạo vị ngọt thanh từ củ cải trắng, cà rốt, bí đỏ, nấm đông cô thay cho bột ngọt hay nước chấm mặn.","Theo dõi huyết áp tại nhà đều đặn và quan sát màu nước tiểu vàng nhạt trong trẻo."]',
    '{"include_articles_by_condition":true,"include_foods_categories":["rau củ","ngũ cốc nguyên cám","ngũ cốc","đậu hạt","hạt có dầu","hạt dầu","rong biển"],"include_recipe_slugs":["muoi-me-nhiet-doi-20-1","sup-miso-wakame-rau-cu","canh-rong-bien-cu-cai-trang","rau-cu-luoc-cham-sot-miso-me","com-gao-lut-ngam-mem","chao-yen-mach-hat-sen-tao-do","canh-bi-dao-hat-y-di"],"max_articles":20,"max_recipes":25}',
    'Người tăng huyết áp đang dùng thuốc, suy tim, phù nề, xơ gan cổ trướng hoặc bệnh thận mạn cần kiểm soát chặt muối, miso, tamari, rong biển và lượng nước theo chỉ định bác sĩ. Tuyệt đối không tự ý ngưng thuốc huyết áp.',
    'Tài liệu chỉ phục vụ mục đích giáo dục dinh dưỡng và phòng bệnh chủ động, không thay thế chẩn đoán hay điều trị y khoa. Thực phẩm bảo vệ sức khỏe không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.',
    'published',
    'v2026.12.23-init',
    'Ban biên tập Bếp Thực Dưỡng',
    '2026-12-23'
  ),
  (
    'guide_duong_huyet_tieu_duong',
    'cam-nang-duong-huyet-tieu-duong',
    'Ổn Định Đường Huyết & Phòng Ngừa Tiểu Đường Tuýp 2 Từ Bữa Cơm Hằng Ngày',
    'Chiến lược chọn tinh bột nguyên hạt, phối hợp chất xơ – đạm thực vật và thứ tự ăn giúp làm êm đỉnh đường huyết sau bữa ăn.',
    'phong-ngua-tieu-duong-type-2',
    'Người tiền đái tháo đường, người có tiền sử gia đình tiểu đường tuýp 2 hoặc muốn kiểm soát cân nặng và năng lượng ổn định.',
    'Không cần cắt bỏ hoàn toàn tinh bột hay nhịn đói khắc nghiệt. Chìa khóa phòng ngừa rối loạn đường huyết nằm ở chất lượng carbohydrate nguyên cám, lượng chất xơ hòa tan từ đậu hạt – rau xanh, nhai chậm và duy trì khối cơ đều đặn.',
    '["Ngâm gạo lứt 4–8 giờ trước khi nấu và luân phiên cùng hạt kê, ý dĩ, đậu đỏ để đa dạng vi chất.","Luôn kết hợp tinh bột cùng ít nhất 1 đĩa rau luộc/hấp và 1 phần đạm sạch trong cùng bữa ăn.","Chia khẩu phần điều độ, không bỏ bữa rồi ăn bù quá nhiều vào buổi tối.","Thay trà sữa, nước ngọt đóng chai bằng trà gạo lứt rang loãng hoặc nước ấm không đường."]',
    '{"include_articles_by_condition":true,"include_foods_categories":["ngũ cốc nguyên cám","ngũ cốc","đậu hạt","đạm thực vật","rau củ","hạt có dầu"],"include_recipe_slugs":["com-gao-lut-ngam-mem","chao-gao-lut-dau-do","dau-hu-nigari-hap-nam-dong-co","tempeh-ap-chao-sa-nghe","sup-bi-do-hat-dieu-dau-ga","tra-gao-lut-rang-am","chao-gao-lut-dau-do-bi-do"],"max_articles":20,"max_recipes":25}',
    'Người đang điều trị bằng insulin hoặc thuốc hạ đường huyết tuyệt đối không tự ý ngưng hoặc thay đổi liều thuốc; cần theo dõi đường huyết mao mạch sát sao để tránh hạ đường huyết cấp.',
    'Tài liệu chỉ phục vụ mục đích giáo dục dinh dưỡng và phòng bệnh chủ động, không thay thế chẩn đoán hay điều trị y khoa. Thực phẩm bảo vệ sức khỏe không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.',
    'published',
    'v2026.12.23-init',
    'Ban biên tập Bếp Thực Dưỡng',
    '2026-12-23'
  ),
  (
    'guide_giam_viem_xuong_khop',
    'cam-nang-giam-viem-xuong-khop',
    'Giảm Viêm Nền & Chăm Sóc Xương Khớp Bằng Thực Phẩm Toàn Phần',
    'Hướng dẫn giảm tải phản ứng viêm mạn tính cấp độ thấp, đa dạng khoáng chất thực vật và ghi nhật ký theo dõi thực phẩm nhạy cảm.',
    'viem-khop-va-gout',
    'Người hay đau mỏi khớp khi trở trời, người muốn phòng ngừa gout và giảm viêm nền từ thói quen ăn uống hằng ngày.',
    'Phản ứng viêm âm thầm kéo dài liên quan mật thiết đến đường tinh luyện, dầu chiên lại, rượu bia và thiếu vận động. Cẩm nang kết hợp nguyên tắc ôn ấm kinh lạc của Đông y, hướng dẫn thử nghiệm nhóm rau họ cà (Nightshades) và bằng chứng dinh dưỡng chống viêm hiện đại.',
    '["Cắt giảm rượu bia, nước ngọt có fructose cao và thực phẩm siêu chế biến trong khẩu phần tuần.","Ưu tiên thực phẩm giàu chất béo không bão hòa (mè rang, dầu ép lạnh, cá nhỏ ăn xen kẽ) và rau củ theo mùa.","Người nhạy cảm đau khớp có thể thử tạm ngưng cà chua, cà tím, khoai tây 2–3 tuần để ghi nhận phản ứng cá nhân.","Giữ ấm khớp khi thời tiết ẩm lạnh và duy trì vận động nhẹ nhàng phù hợp khả năng."]',
    '{"include_articles_by_condition":true,"include_foods_categories":["rau củ","hạt có dầu","hạt dầu","chất béo lành mạnh","ngũ cốc nguyên cám","đậu hạt"],"include_recipe_slugs":["canh-y-di-cu-sen-taotau","ca-kho-to-nhe-gung-nghe","tra-bancha-gung-loang","rau-cu-luoc-cham-sot-miso-me","ke-nau-bi-do-hat-sen","canh-cu-sen-hat-sen-nam-dong-co"],"max_articles":20,"max_recipes":25}',
    'Người đang đau khớp sưng nóng đỏ dữ dội, cơn gout cấp, sốt kèm đau khớp hoặc có bệnh tự miễn cần khám chuyên khoa cơ xương khớp; người suy thận hoặc tăng acid uric nặng cần hỏi bác sĩ về khẩu phần đậu hạt và cá.',
    'Tài liệu chỉ phục vụ mục đích giáo dục dinh dưỡng và phòng bệnh chủ động, không thay thế chẩn đoán hay điều trị y khoa. Thực phẩm bảo vệ sức khỏe không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.',
    'published',
    'v2026.12.23-init',
    'Ban biên tập Bếp Thực Dưỡng',
    '2026-12-23'
  ),
  (
    'guide_phong_benh_chu_dong',
    'cam-nang-phong-benh-chu-dong',
    'Thoát Trạng Thái Giả Khỏe Mạnh & Phòng Bệnh Chủ Động Từ Căn Bếp',
    'Lộ trình 3 bước giảm viêm nền, tự quan sát 7 dấu hiệu tự nhiên mỗi ngày và áp dụng bữa ăn thực dưỡng nhiệt đới dễ duy trì lâu dài.',
    'phong-benh-chu-dong',
    'Người làm việc căng thẳng, hay mệt mỏi, ngủ chập chờn dù xét nghiệm chưa vượt ngưỡng bệnh lý và gia đình muốn ăn uống phòng bệnh sớm.',
    'Y học cổ truyền gọi nghệ thuật chăm sóc từ khi bệnh chưa thành hình là "Thượng công trị vị bệnh". Cẩm nang giúp bạn nhận diện sớm trạng thái giả khỏe mạnh (sub-health), thiết lập lại nhịp ăn – ngủ – vận động và xây nền dinh dưỡng vững chắc trước khi nghĩ tới bất kỳ loại đồ bổ nào.',
    '["Bước 1: Loại bỏ 3 nguồn gây viêm phổ biến — nước ngọt có đường, đồ chiên ngập dầu công nghiệp và ăn khuya sau 21h.","Bước 2: Duy trì 1–2 bữa/ngày theo khung thực dưỡng nhiệt đới cân bằng (đủ ngũ cốc, rau củ, đạm sạch, canh ấm).","Bước 3: Đi bộ nhẹ 20–30 phút buổi sáng và tự theo dõi 7 dấu hiệu: giấc ngủ, khẩu vị, năng lượng, sắc diện, tiêu hóa, phân và nước tiểu.","Giữ cân nặng an toàn, ăn đa dạng theo mùa và tuyệt đối tránh các chế độ ăn đơn điệu kéo dài."]',
    '{"include_articles_by_condition":true,"include_foods_categories":["ngũ cốc nguyên cám","ngũ cốc","đậu hạt","đạm thực vật","rau củ","hạt có dầu","chất béo lành mạnh"],"include_recipe_slugs":["com-gao-lut-ngam-mem","sup-miso-wakame-rau-cu","chao-gao-lut-dau-do","ke-nau-bi-do-hat-sen","bun-gao-lut-tron-dau-me-rau-thom","tra-gao-lut-rang-am","tra-bancha-gung-loang"],"max_articles":20,"max_recipes":25}',
    'Không dùng phương pháp phòng bệnh tại nhà để trì hoãn cấp cứu khi có đau tức ngực, khó thở, sụt cân nhanh không rõ nguyên nhân, đi tiêu ra máu hoặc sốt kéo dài. Không áp nóng ngoài da lên vùng viêm cấp, vết thương hở hay vùng mất cảm giác da.',
    'Tài liệu chỉ phục vụ mục đích giáo dục dinh dưỡng và phòng bệnh chủ động, không thay thế chẩn đoán hay điều trị y khoa. Thực phẩm bảo vệ sức khỏe không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.',
    'published',
    'v2026.12.23-init',
    'Ban biên tập Bếp Thực Dưỡng',
    '2026-12-23'
  );
