-- Seed SQL chuẩn schema migrations/0001_init.sql cho Cloudflare D1 (bepthucduong-db)
-- Nguồn: Tổng hợp & lọc YMYL từ 4 sách PDF chuyên biệt của dự án bepthucduong.org
-- Quy tắc: Dùng INSERT OR IGNORE (KHÔNG dùng INSERT OR REPLACE, KHÔNG xóa dữ liệu cũ).
-- Trạng thái bài viết mặc định là 'review' để biên tập viên duyệt trước khi chuyển sang 'published'.
-- Lưu ý D1 remote: Cloudflare D1 bật sẵn foreign keys và chặn câu lệnh PRAGMA khi chạy --remote, nên không gọi PRAGMA ở đây.

-- 1. Bảng sources (4 nguồn sách đã gắn licence_status = 'copyrighted')
INSERT OR IGNORE INTO sources (id, type, title, author, year, era, licence_status, notes, url) VALUES
  ('src_33_cau_hoi_td_2017', 'modern_book', '33 Câu Hỏi Đáp Thực Dưỡng Giúp Phục Hồi Sức Khỏe', 'Lương y Trần Ngọc Tài', '2017', 'Hiện đại', 'copyrighted', 'Tóm lược/diễn giải có ghi nguồn, không sao chép nguyên văn. Giữ nguyên tắc cân bằng, ăn xen kẽ, trợ phương ngoài da và lưu ý an toàn. Rà soát lại hồ sơ ATTP-XNCB (in năm 2015-2016) của 12 sản phẩm G&W Australia trước khi thương mại hóa.', ''),
  ('src_cot_tuy_td_2018', 'modern_book', 'Cốt Tủy Thực Dưỡng', 'Lương y Trần Ngọc Tài (Thường Huệ Nguyên)', '2018', 'Hiện đại', 'copyrighted', 'Tóm lược/diễn giải có ghi nguồn. Đã loại bỏ hoàn toàn tuyên bố YMYL rủi ro cao ở phụ lục tr.103 (nhận định Canh Dưỡng Sinh chữa HIV/viêm gan A-D/HP và phủ nhận toàn bộ thuốc/vitamin).', ''),
  ('src_dinh_duong_that_truyen_2008', 'modern_book', 'Dinh Dưỡng Học Bị Thất Truyền - Đẩy Lùi Bệnh Tật', 'TS.BS Vương Đào', '2008', 'Hiện đại', 'copyrighted', 'Tóm lược/diễn giải có ghi nguồn. Khai thác khung giả khỏe mạnh, chuỗi phục hồi dinh dưỡng 9 chữ, vai trò trung tâm của gan và cơ chế viêm mạn tính. Không khuyến khích tự ý ngưng thuốc điều trị.', ''),
  ('src_nau_an_nhiet_doi_2014', 'modern_book', 'Chỉ Dẫn (Nấu) Ăn Thực Dưỡng Dành Cho Khí Hậu Nhiệt Đới', 'Richard Seth (biên tập Bepthucduong.com)', '2014', 'Hiện đại', 'copyrighted', 'Tóm lược/diễn giải có ghi nguồn. Nền tảng điều chỉnh thực dưỡng cho khí hậu nóng ẩm Việt Nam. Đã kiểm chứng/làm mềm nhận định nước lọc điện thành âm và tỷ lệ canxi mè (100g khô vs 100ml sữa lỏng).', '');

-- 2. Bảng knowledge_units (18 đơn vị tri thức lõi phân rõ 3 lớp: classic / practice / modern)
INSERT OR IGNORE INTO knowledge_units (id, title, summary, layer, source_id, location, master_slug, reviewed_by, reviewed_at) VALUES
  ('ku_td_01', 'Không có một thực đơn chung cho mọi người và mọi vùng khí hậu', 'Áp dụng nguyên tắc Thân Thổ Bất Nhị: cơ thể phải hài hòa với khí hậu nóng ẩm, mùa vụ và thổ nhưỡng nơi đang sống.', 'classic', 'src_cot_tuy_td_2018', 'Phần Hỏi đáp', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'),
  ('ku_td_02', 'Khung tỷ lệ bữa ăn thực dưỡng vùng nhiệt đới', 'Gợi ý 50-60% ngũ cốc nguyên cám, 25-30% rau củ theo mùa, 10-15% đậu/đạm thực vật & rong biển, 5% súp miso.', 'practice', 'src_nau_an_nhiet_doi_2014', 'tr.6-7', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'),
  ('ku_td_03', 'Ngưỡng cân nặng tối thiểu và nguyên tắc ăn xen kẽ', 'Giữ cân nặng tham khảo (chiều cao cm - 110, nam cộng thêm 5kg) và ăn xen kẽ để tránh gầy rộc, khô kiệt hay mất cân bằng kéo dài.', 'practice', 'src_33_cau_hoi_td_2017', 'tr.12', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'),
  ('ku_td_04', 'Tỷ lệ muối mè linh hoạt theo thể trạng (6:1 đến 35:1)', 'Muối tính Dương mạnh; không áp dụng cứng nhắc tỷ lệ 10:1 mà điều chỉnh giảm mặn cho vùng nóng, người trung niên và người nhạy cảm với natri.', 'practice', 'src_33_cau_hoi_td_2017', 'tr.4-5', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'),
  ('ku_td_05', 'Chọn miso ủ ngắn hạn cho khí hậu nóng ẩm', 'Người khỏe tại vùng nhiệt đới ưu tiên miso ủ 6 tháng đến 2 năm dùng loãng hàng ngày; Hatcho miso ủ 3-5 năm chỉ cân nhắc liều nhỏ khi thể trạng phù hợp.', 'practice', 'src_nau_an_nhiet_doi_2014', 'Mục miso', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'),
  ('ku_td_06', 'Trạng thái giả khỏe mạnh (sub-health) và bào mòn dự trữ', 'Nhiều người xét nghiệm chưa vượt ngưỡng bệnh lý nhưng vẫn mệt mỏi, ngủ kém vì cơ thể đang rút cạn dự trữ chức năng trước khi bệnh mạn tính khởi phát.', 'modern', 'src_dinh_duong_that_truyen_2008', 'tr.14-19', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'),
  ('ku_td_07', 'Chuỗi phục hồi 9 chữ: Tổn thương -> Phục hồi -> Nguyên liệu -> Chất dinh dưỡng', 'Tế bào cần đầy đủ nguyên liệu nền (đạm, chất béo thiết yếu, vitamin, khoáng chất) để sửa chữa tổn thương và duy trì cân bằng nội môi.', 'modern', 'src_dinh_duong_that_truyen_2008', 'tr.33', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'),
  ('ku_td_08', 'Gan là trung tâm điều phối đạm, mỡ và đường', 'Gan tổng hợp albumin, enzyme, plasmin, lecithin, dịch mật và điều hòa glycogen; suy giảm chức năng gan gắn chặt với mỡ máu, xơ vữa, tăng huyết áp và đường huyết.', 'modern', 'src_dinh_duong_that_truyen_2008', 'tr.51-77', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'),
  ('ku_td_09', 'Hóa giải mâu thuẫn đạm ít vs nhu cầu đạm sửa chữa tế bào', 'Không cắt đạm cực đoan; mức đạm tham khảo khoảng 1g/kg/ngày ở người trưởng thành khỏe mạnh giúp giữ khối cơ, miễn dịch và enzyme gan (trừ bệnh thận mạn có chỉ định riêng).', 'modern', 'src_dinh_duong_that_truyen_2008', 'Mục chuyển hóa đạm', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'),
  ('ku_td_10', 'Ưu tiên dầu ép lạnh (mè, ô liu) thay dầu tinh luyện chiên lại', 'Dầu béo tự nhiên ít biến tính nhiệt giúp giảm chất béo oxy hóa, hỗ trợ hấp thu vitamin tan trong dầu (A, D, E, K) và hạn chế viêm nội mô mạch máu.', 'practice', 'src_nau_an_nhiet_doi_2014', 'Mục chất béo', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'),
  ('ku_td_11', 'Uống nước theo màu nước tiểu thay vì ép cứng nhắc 8 ly/ngày', 'Quan sát nước tiểu vàng nhạt trong trẻo và tần suất đi tiểu đều; uống nước ấm từng ngụm nhỏ rải rác thay vì nhịn khát cực đoan hoặc uống dồn nước đá lạnh.', 'practice', 'src_nau_an_nhiet_doi_2014', 'tr.20', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'),
  ('ku_td_12', 'Đa dạng ngũ cốc bản địa và ngâm gạo lứt trước khi nấu', 'Luân phiên gạo lứt hạt dài/vừa, kê, ý dĩ, bắp; ngâm gạo lứt trước khi nấu giúp hạt mềm, dễ nhai kỹ và giảm một phần axit phytic.', 'practice', 'src_nau_an_nhiet_doi_2014', 'Mục ngũ cốc', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'),
  ('ku_td_13', 'Chọn rau củ theo hướng sinh trưởng và lưu ý nhóm cà (Nightshades)', 'Người đau khớp hoặc nhạy cảm viêm có thể thử tạm ngưng cà tím, cà chua, khoai tây vài tuần để theo dõi phản ứng cơ thể mà vẫn giữ đa dạng rau củ khác.', 'classic', 'src_nau_an_nhiet_doi_2014', 'Mục rau củ & Nightshades', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'),
  ('ku_td_14', 'Muối biển tự nhiên vẫn chứa ~95% NaCl', 'Dù còn khoảng 4% KCl và vết khoáng vi lượng, muối biển vẫn phải kiểm soát tổng lượng natri như muối thường để bảo vệ huyết áp và thận.', 'modern', 'src_nau_an_nhiet_doi_2014', 'Mục muối', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'),
  ('ku_td_15', 'Kiểm soát viêm mạn tính cấp độ thấp để giảm nguy cơ xơ hóa', 'Viêm âm thầm kéo dài do đường tinh luyện, dầu chiên lại và thức khuya khiến mô sửa chữa lệch chuẩn, là nền tảng của nhiều bệnh mạn tính.', 'modern', 'src_dinh_duong_that_truyen_2008', 'tr.81-111', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'),
  ('ku_td_16', 'Trợ phương ngoài da hỗ trợ thư giãn và lưu thông khí huyết', 'Áp gừng nóng, cao khoai sọ hoặc ngâm mông lá cải khô giúp giãn mạch ngoại vi, dễ chịu vùng lưng/bụng; tránh vùng viêm cấp, vết thương hở hoặc người mất cảm giác da.', 'practice', 'src_33_cau_hoi_td_2017', 'Mục trợ phương', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'),
  ('ku_td_17', 'Ba giới hạn của đồ bổ truyền thống khi thiếu nền dinh dưỡng', 'Xây chắc bữa ăn chính giàu đạm sạch, chất xơ và vi chất nền trước khi tính đến các loại thảo mộc hay đồ bổ dùng lẻ tẻ.', 'modern', 'src_dinh_duong_that_truyen_2008', 'tr.44-45', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'),
  ('ku_td_18', 'Kiểm chứng so sánh canxi mè vs sữa và quy chuẩn TPBVSK', 'Tỷ lệ canxi mè cao hơn sữa chỉ xét trên 100g mè khô vs 100ml sữa lỏng. Mọi sản phẩm thực dưỡng hiện đại đều phải ghi rõ không thay thế thuốc chữa bệnh.', 'modern', 'src_nau_an_nhiet_doi_2014', 'tr.21 (hiệu đính)', '', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23');

-- 3. Bảng articles (3 bài viết trụ cột chuẩn 3 lớp + red_flags, trạng thái 'review')
INSERT OR IGNORE INTO articles (id, slug, title, excerpt, condition_slug, classic_section, practice_section, modern_section, red_flags, status, ymyl_check_passed, ymyl_violations_json, reviewed_by, reviewed_at) VALUES
  (
    'art_gan_dam_thuc_duong',
    'an-thuc-duong-bi-met-sut-can-nhanh-gan-va-chat-dam',
    'Ăn Thực Dưỡng Bị Mệt, Sụt Cân Nhanh: Góc Nhìn Gan, Chất Đạm & Cách Cân Bằng An Toàn',
    'Vì sao kiêng khem cực đoan với cơm lứt muối mè khiến nhiều người hụt hơi, lạnh tay chân và cách điều chỉnh tỷ lệ đạm – chất béo bền vững.',
    'roi-loan-chuyen-hoa',
    'Triết lý Đông phương và thực dưỡng đúng nghĩa hướng tới sự cân bằng bền vững, không đẩy cơ thể vào trạng thái khô kiệt hay quá dương. Cân nặng tham khảo (chiều cao cm - 110, nam cộng 5kg) và nguyên tắc ăn xen kẽ giúp bảo vệ chính khí.',
    'Xây dựng mâm cơm nhiệt đới theo tỷ lệ 50-60% ngũ cốc nguyên cám (luân phiên gạo lứt ngâm, kê, ý dĩ), 25-30% rau củ theo mùa, 10-15% đạm thực vật & rong biển (đậu hũ nigari, tempeh, natto, đậu hạt) và 5% súp miso loãng. Ăn rau và đạm trước, tinh bột sau để êm đỉnh đường huyết.',
    'Gan là trung tâm điều phối cả 3 nhóm chất: tổng hợp albumin/enzyme từ đạm, tạo lecithin/dịch mật từ chất béo và điều hòa glycogen/tân tạo đường. Mức đạm tham khảo cho người trưởng thành khỏe mạnh khoảng 1g/kg/ngày giúp duy trì khối cơ và nguyên liệu sửa chữa tế bào.',
    'Người nhẹ cân, sụt cân nhanh, phụ nữ mang thai/cho con bú, trẻ em và người cao tuổi suy nhược không áp dụng ăn kiêng khắc nghiệt. Người bệnh thận mạn cần bác sĩ chỉ định định mức đạm, kali, phospho. Đi khám ngay nếu chóng mặt kéo dài, tim đập nhanh, phù nề, vàng da hoặc tụt đường huyết. Không tự ý ngưng thuốc điều trị.',
    'review',
    1,
    '[]',
    'Ban biên tập Bếp Thực Dưỡng',
    '2026-12-23'
  ),
  (
    'art_thuc_duong_nhiet_doi_viet_nam',
    'thuc-duong-nhiet-doi-muoi-me-miso-nuoc-uong',
    'Thực Dưỡng Vùng Nhiệt Đới: Cách Dùng Muối Mè, Miso & Uống Nước Đúng Cho Khí Hậu Việt Nam',
    'Điều chỉnh gia vị lên men, lượng muối mè và cách uống nước để tránh khát khô cổ, táo bón và tăng áp lực huyết áp giữa khí hậu nóng ẩm.',
    'tang-huyet-ap',
    'Nguyên tắc Thân Thổ Bất Nhị nhắc chúng ta rằng cách ăn phải hài hòa với khí hậu nơi đang sống. Các công thức ôn đới mặn và đậm đặc không thể bê nguyên sang mùa nắng nóng Việt Nam.',
    'Dùng muối mè tỷ lệ linh hoạt 15:1 đến 35:1 cho người khỏe vùng nóng (mè rang giã dập nhẹ). Chọn miso ủ 6 tháng đến 2 năm pha loãng sau khi tắt bếp. Uống nước ấm từng ngụm nhỏ, quan sát nước tiểu vàng nhạt trong trẻo thay vì ép cứng 8 ly/ngày.',
    'Muối biển tự nhiên vẫn chứa khoảng 95% NaCl (kèm ~4% KCl và vết khoáng vi lượng) nên cần kiểm soát tổng natri để bảo vệ mạch máu và thận. Tỷ lệ canxi mè cao hơn sữa chỉ đúng khi so 100g mè khô với 100ml sữa lỏng, do đó vẫn cần đa dạng rau xanh và đậu hạt.',
    'Người tăng huyết áp, suy tim, xơ gan cổ trướng, phù nề hoặc bệnh thận mạn cần hạn chế chặt muối mè, miso, tamari và hỏi bác sĩ về giới hạn nước nếu đang dùng thuốc lợi tiểu. Đi khám nếu nước tiểu sẫm màu kéo dài, chóng mặt khi đứng lên hoặc huyết áp tăng cao liên tục.',
    'review',
    1,
    '[]',
    'Ban biên tập Bếp Thực Dưỡng',
    '2026-12-23'
  ),
  (
    'art_gia_khoe_manh_phong_benh_chu_dong',
    'trang-thai-gia-khoe-manh-va-phong-benh-chu-dong',
    'Trạng Thái Giả Khỏe Mạnh & Chiến Lược Phòng Bệnh Mãn Tính Chủ Động Từ Căn Bếp',
    'Khi kết quả xét nghiệm còn trong giới hạn bình thường nhưng cơ thể đã mệt mỏi, ngủ kém — lộ trình 3 bước giảm tải viêm mạn tính từ bữa ăn hàng ngày.',
    'phong-benh-chu-dong',
    'Y học cổ truyền nhấn mạnh Thượng công trị vị bệnh: điều chỉnh ngay từ khi cơ thể mới chớm lệch chuẩn qua quan sát 7 dấu hiệu tự nhiên mỗi ngày (giấc ngủ, khẩu vị, năng lượng, sắc diện, tiêu hóa, phân và nước tiểu).',
    'Lộ trình 3 bước: (1) Cắt 3 nguồn gây viêm phổ biến gồm nước ngọt có đường, đồ chiên ngập dầu công nghiệp và ăn khuya sau 21h; (2) Áp dụng 1-2 bữa/ngày theo khung thực dưỡng nhiệt đới dễ tiêu; (3) Đi bộ nhẹ 20-30 phút mỗi sáng và kết hợp trợ phương ngoài da an toàn (áp nóng gừng nhẹ, ngâm mông lá cải khô khi lưng bụng lạnh mỏi).',
    'Chuỗi 9 chữ Tổn thương -> Phục hồi -> Nguyên liệu -> Chất dinh dưỡng giải thích vì sao viêm mạn tính cấp độ thấp bào mòn dự trữ chức năng trước khi bệnh lý lộ diện. Thảo dược hay đồ bổ lẻ tẻ khó bền vững nếu thiếu nền đạm sạch, chất xơ và vi khoáng mỗi ngày.',
    'Không áp nóng lên vùng da đang viêm đỏ cấp, vết thương hở, người sốt cao hoặc mất cảm giác da do biến chứng đái tháo đường. Đi khám ngay nếu đau tức ngực, khó thở, sụt cân nhanh không rõ nguyên nhân, đi tiêu ra máu hoặc sốt kéo dài. Thực phẩm bảo vệ sức khỏe không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.',
    'review',
    1,
    '[]',
    'Ban biên tập Bếp Thực Dưỡng',
    '2026-12-23'
  );

-- 4. Bảng article_sources (liên kết bài viết với nguồn sách)
INSERT OR IGNORE INTO article_sources (article_id, source_id, citation_note) VALUES
  ('art_gan_dam_thuc_duong', 'src_dinh_duong_that_truyen_2008', 'Cơ chế gan điều phối đạm/mỡ/đường và chuỗi phục hồi dinh dưỡng.'),
  ('art_gan_dam_thuc_duong', 'src_33_cau_hoi_td_2017', 'Ngưỡng cân nặng tối thiểu và nguyên tắc ăn xen kẽ (tr.12).'),
  ('art_gan_dam_thuc_duong', 'src_cot_tuy_td_2018', 'Triết lý cân bằng bền vững và phòng tránh cực đoan.'),
  ('art_gan_dam_thuc_duong', 'src_nau_an_nhiet_doi_2014', 'Khung tỷ lệ bữa ăn thực dưỡng nhiệt đới (tr.6-7).'),
  ('art_thuc_duong_nhiet_doi_viet_nam', 'src_nau_an_nhiet_doi_2014', 'Hướng dẫn miso ủ ngắn, muối biển, nước uống theo nước tiểu (tr.20-21).'),
  ('art_thuc_duong_nhiet_doi_viet_nam', 'src_33_cau_hoi_td_2017', 'Tỷ lệ muối mè linh hoạt theo thể trạng (tr.4-5).'),
  ('art_thuc_duong_nhiet_doi_viet_nam', 'src_cot_tuy_td_2018', 'Nguyên tắc Thân Thổ Bất Nhị và dấu hiệu dư/thiếu muối.'),
  ('art_gia_khoe_manh_phong_benh_chu_dong', 'src_dinh_duong_that_truyen_2008', 'Khái niệm giả khỏe mạnh, viêm mạn tính và 3 giới hạn của đồ bổ.'),
  ('art_gia_khoe_manh_phong_benh_chu_dong', 'src_33_cau_hoi_td_2017', 'Trợ phương ngoài da an toàn (áp gừng, ngâm mông lá cải).'),
  ('art_gia_khoe_manh_phong_benh_chu_dong', 'src_nau_an_nhiet_doi_2014', 'Khung bữa ăn nhiệt đới giảm tải cho hệ tiêu hóa.');
