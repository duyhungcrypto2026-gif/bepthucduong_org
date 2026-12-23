-- Seed SQL mở rộng (10 foods + 15 recipes + 5 conditions) chuẩn schema migrations/0001_init.sql
-- Yêu cầu: Đã chạy seed/curated-books-seed.sql trước để có đủ 4 bản ghi trong bảng sources.
-- Quy tắc: Chỉ dùng INSERT OR IGNORE, không xóa dữ liệu cũ, không cam kết chữa bệnh.
-- Lưu ý Cloudflare D1: Không dùng PRAGMA foreign_keys = ON; vì D1 remote bật foreign keys mặc định và từ chối PRAGMA (SQLITE_AUTH).

-- 1. Bảng foods (10 thực phẩm nền thực dưỡng nhiệt đới)
INSERT OR IGNORE INTO foods (
  id, slug, name, scientific_name, category, yin_yang_score, nature, flavors,
  five_element, organs, season, nutrition_json, cautions, modern_evidence_note,
  source_id, reviewed_by, reviewed_at
) VALUES
  (
    'food_gao_lut_hat_dai', 'gao-lut-hat-dai', 'Gạo lứt hạt dài', 'Oryza sativa', 'ngũ cốc nguyên cám',
    0, 'bình', 'ngọt', 'thổ', 'tỳ, vị', 'quanh năm',
    '{"energy_basis":"100g khô","note":"Giàu chất xơ, vitamin nhóm B và khoáng vi lượng ở lớp cám"}',
    'Cần ngâm trước khi nấu và nhai kỹ; người viêm loét dạ dày cấp nên dùng dạng cháo hoặc váng gạo.',
    'Tinh bột hấp thu chậm hơn gạo trắng, hỗ trợ làm êm đỉnh đường huyết sau ăn và cung cấp chất xơ.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'food_hat_ke', 'hat-ke', 'Hạt kê vàng', 'Panicum miliaceum', 'ngũ cốc nguyên cám',
    1, 'ôn', 'ngọt, nhạt', 'thổ', 'tỳ, vị, thận', 'thu, đông, mưa',
    '{"energy_basis":"100g khô","note":"Dễ tiêu, không chứa gluten"}',
    'Dùng đa dạng luân phiên với gạo lứt, tránh ăn một loại duy nhất quá lâu.',
    'Cung cấp carbohydrate phức hợp và khoáng chất, phù hợp người cần bữa sáng nhẹ bụng.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'food_dau_do_azuki', 'dau-do-azuki', 'Đậu đỏ hạt nhỏ', 'Vigna angularis', 'đậu hạt',
    1, 'bình', 'ngọt', 'thủy', 'thận, tâm', 'quanh năm',
    '{"energy_basis":"100g khô","note":"Đạm thực vật, chất xơ hòa tan và kali"}',
    'Ngâm kỹ và nấu chín mềm để giảm đầy hơi; người suy thận mạn cần kiểm soát lượng kali.',
    'Nguồn đạm thực vật và chất xơ giúp no lâu và hỗ trợ cân bằng đường huyết.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'food_me_vang_nguyen_vo', 'me-vang-nguyen-vo', 'Mè vàng nguyên vỏ', 'Sesamum indicum', 'hạt có dầu',
    1, 'bình', 'ngọt, bùi', 'thủy', 'can, thận', 'quanh năm',
    '{"energy_basis":"100g khô","note":"Chất béo không bão hòa, vitamin E, canxi (so sánh 100g khô khác 100ml sữa lỏng)"}',
    'Rang nhỏ lửa tránh cháy khét; giã dập nhẹ để dễ tiêu hóa và hấp thu.',
    'Chứa axit béo lành mạnh và chất chống oxy hóa; khẩu phần thực tế mỗi bữa thường nhỏ (1-2 muỗng).',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'food_rong_bien_wakame', 'rong-bien-wakame', 'Rong biển wakame', 'Undaria pinnatifida', 'rong biển',
    -2, 'hàn', 'mặn', 'thủy', 'thận, bàng quang', 'hạ, quanh năm',
    '{"energy_basis":"khô ngâm nở","note":"Giàu khoáng vi lượng, chất xơ và i-ốt"}',
    'Dùng lượng nhỏ mỗi bữa; người bệnh tuyến giáp nhạy cảm với i-ốt cần hỏi bác sĩ.',
    'Cung cấp vi khoáng biển và chất xơ hòa tan nhưng cần kiểm soát lượng i-ốt và natri.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'food_dau_hu_nigari', 'dau-hu-nigari', 'Đậu hũ muối nigari', 'Glycine max', 'đạm thực vật',
    -1, 'lương', 'ngọt', 'kim', 'tỳ, vị, đại trường', 'quanh năm',
    '{"energy_basis":"100g","note":"Đạm thực vật mềm, dễ tiêu, ít chất béo bão hòa"}',
    'Người dị ứng đậu nành tránh dùng; chọn đậu hũ làm từ nigari tự nhiên ít phụ gia.',
    'Nguồn protein thực vật dễ hấp thu, hỗ trợ thay thế bớt đạm động vật nhiều mỡ bão hòa.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'food_tempeh', 'tempeh', 'Tempeh (đậu nành lên men)', 'Glycine max', 'đạm lên men',
    0, 'bình', 'bùi, ngọt', 'thổ', 'tỳ, vị', 'quanh năm',
    '{"energy_basis":"100g","note":"Đạm thực vật lên men toàn hạt giàu chất xơ"}',
    'Tránh dùng nếu dị ứng đậu nành; nấu chín kỹ trước khi ăn.',
    'Quá trình lên men giúp dễ tiêu hóa đạm hơn và giữ lại toàn bộ chất xơ của hạt đậu.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'food_miso_nhiet_doi', 'miso-u-nhiet-doi', 'Miso ủ 6-12 tháng (vùng nhiệt đới)', '', 'gia vị lên men',
    2, 'ôn', 'mặn, ngọt dịu', 'thủy', 'tỳ, thận', 'quanh năm',
    '{"energy_basis":"1 thìa pha loãng","note":"Axit amin dễ tiêu và men lên men, hàm lượng natri cao"}',
    'Hòa vào nước ấm sau khi tắt bếp; người tăng huyết áp, suy tim hoặc bệnh thận phải hạn chế chặt natri.',
    'Thực phẩm lên men hỗ trợ đa dạng hệ vi sinh đường ruột khi dùng loãng điều độ.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'food_cu_cai_trang', 'cu-cai-trang', 'Củ cải trắng', 'Raphanus sativus', 'rau củ',
    -1, 'lương', 'ngọt, hơi cay', 'kim', 'phế, vị', 'quanh năm',
    '{"energy_basis":"100g","note":"Ít năng lượng, giàu nước và chất xơ"}',
    'Nấu chín ấm cho người thể hàn hoặc dễ đầy bụng.',
    'Hỗ trợ bổ sung chất xơ và tạo vị ngọt tự nhiên cho nước dùng rau củ không đường.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'food_dau_me_ep_lanh', 'dau-me-ep-lanh', 'Dầu mè ép lạnh', 'Sesamum indicum', 'chất béo lành mạnh',
    1, 'ôn', 'bùi, thơm', 'thổ', 'can, thận', 'quanh năm',
    '{"energy_basis":"1 muỗng canh","note":"Chất béo không bão hòa, vitamin E"}',
    'Không dùng chiên ngập dầu nhiệt cao; bảo quản nơi thoáng mát tránh ánh nắng trực tiếp.',
    'Ít chất béo chuyển hóa so với dầu tinh luyện chiên lại, giúp hấp thu vitamin tan trong dầu.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  );

-- 2. Bảng conditions (5 chủ đề phòng bệnh chủ động phục vụ SEO & tìm kiếm FTS5)
INSERT OR IGNORE INTO conditions (
  id, slug, name, summary, evidence_summary, diet_principles, red_flags,
  classic_view, practice_view, source_id, reviewed_by, reviewed_at
) VALUES
  (
    'cond_roi_loan_chuyen_hoa', 'roi-loan-chuyen-hoa', 'Rối loạn chuyển hóa & Gan nhiễm mỡ',
    'Nhóm yếu tố nguy cơ gồm thừa mỡ bụng, mỡ máu cao, kháng insulin và gan nhiễm mỡ không do rượu.',
    'Giảm đường tinh luyện, chất béo chuyển hóa, kiểm soát tổng năng lượng và tăng vận động giúp cải thiện độ nhạy insulin và chức năng gan.',
    'Ăn đủ đạm sạch (~1g/kg/ngày ở người khỏe), ưu tiên tinh bột nguyên cám, chất xơ rau củ và ăn theo thứ tự rau -> đạm -> tinh bột.',
    'Đi khám ngay khi đau hạ sườn phải, vàng da, vàng mắt, mệt lả kéo dài hoặc xét nghiệm men gan tăng cao.',
    'Can chủ sơ tiết; ăn uống thừa béo ngọt kéo dài gây tỳ hư, đàm thấp ứ trệ.',
    'Áp dụng khung bữa ăn thực dưỡng nhiệt đới cân bằng, tuyệt đối không kiêng đạm cực đoan.',
    'src_dinh_duong_that_truyen_2008', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'cond_tang_huyet_ap', 'tang-huyet-ap', 'Tăng huyết áp & Kiểm soát natri',
    'Phòng ngừa và hỗ trợ ổn định huyết áp thông qua giảm natri, cân bằng chất béo và lối sống điều độ.',
    'Giảm lượng muối tiêu thụ mỗi ngày và tăng rau xanh giàu chất xơ là biện pháp nền tảng đã được chứng minh giúp hỗ trợ kiểm soát huyết áp.',
    'Điều chỉnh muối mè xuống tỷ lệ nhạt 20:1 đến 35:1, pha loãng miso/tamari, ưu tiên vị ngọt tự nhiên từ rau củ.',
    'Đi cấp cứu nếu huyết áp tăng vọt kèm đau đầu dữ dội, nhìn mờ, tức ngực, khó thở hoặc yếu nửa người. Không tự ý ngưng thuốc huyết áp.',
    'Cân bằng Âm Dương tránh dùng quá nhiều vị mặn và thực phẩm tính Dương co thắt.',
    'Nấu nhạt dần từng tuần để vị giác thích nghi, theo dõi nước tiểu và huyết áp tại nhà.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'cond_tieu_duong_type_2', 'phong-ngua-tieu-duong-type-2', 'Đường huyết cao & Phòng ngừa tiểu đường tuýp 2',
    'Chiến lược ăn uống giúp làm êm đỉnh đường huyết sau ăn và bảo vệ dự trữ chuyển hóa lâu dài.',
    'Tinh bột nguyên cám giàu chất xơ, thứ tự ăn hợp lý và duy trì khối cơ giúp cải thiện đáp ứng đường huyết sau bữa ăn.',
    'Kết hợp gạo lứt/kê với đạm thực vật và rau luộc; nhai chậm, tránh nước ngọt và ăn khuya.',
    'Người đang dùng insulin hoặc thuốc hạ đường huyết tuyệt đối không tự ngưng thuốc. Đi khám khi có dấu hiệu tụt đường huyết (run tay, vã mồ hôi) hoặc đường huyết tăng cao kéo dài.',
    'Điều hòa tỳ vị, tránh lạm dụng vị ngọt tinh luyện làm hao tổn tân dịch.',
    'Chia khẩu phần đều, không nhịn đói cực đoan gây dao động đường huyết.',
    'src_dinh_duong_that_truyen_2008', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'cond_viem_khop_man_tinh', 'viem-khop-va-gout', 'Khó chịu khớp & Kiểm soát viêm nền',
    'Giảm tải phản ứng viêm mạn tính cấp độ thấp thông qua thực phẩm toàn phần và theo dõi thực phẩm nhạy cảm.',
    'Hạn chế thực phẩm siêu chế biến, rượu bia, đồ uống nhiều đường và duy trì cân nặng hợp lý giúp giảm gánh nặng lên khớp.',
    'Tăng cường rau củ theo mùa, dầu ép lạnh; người nhạy cảm có thể thử nghiệm tạm ngưng nhóm cà (cà chua, cà tím, khoai tây) trong vài tuần để đánh giá.',
    'Đi khám chuyên khoa khi khớp sưng nóng đỏ dữ dội, cứng khớp buổi sáng kéo dài hoặc sốt kèm đau khớp.',
    'Phong hàn thấp ứ trệ kinh lạc gây đau mỏi khi thay đổi thời tiết.',
    'Ăn ấm vừa phải, giữ ấm khớp và vận động nhẹ nhàng mỗi ngày.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'cond_phong_benh_chu_dong', 'phong-benh-chu-dong', 'Trạng thái giả khỏe mạnh & Phòng bệnh chủ động',
    'Nhận diện sớm dấu hiệu mệt mỏi, ngủ kém, rối loạn tiêu hóa trước khi chuyển thành bệnh mạn tính.',
    'Điều chỉnh giấc ngủ, giảm viêm nền từ bữa ăn và vận động đều giúp duy trì dự trữ chức năng cơ thể.',
    'Cắt 3 nguồn gây viêm (nước ngọt, chiên ngập dầu công nghiệp, ăn khuya sau 21h) và duy trì 1-2 bữa/ngày theo chuẩn thực dưỡng nhiệt đới.',
    'Không dùng phương pháp phòng bệnh để trì hoãn cấp cứu khi có đau ngực, khó thở, sụt cân không rõ nguyên nhân hoặc tiêu ra máu.',
    'Thượng công trị vị bệnh: điều chỉnh từ lúc cơ thể mới chớm mất cân bằng.',
    'Tự quan sát 7 dấu hiệu tự nhiên hàng ngày (ngủ, khẩu vị, năng lượng, sắc diện, tiêu hóa, phân, nước tiểu).',
    'src_dinh_duong_that_truyen_2008', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  );

-- 3. Bảng recipes (15 công thức ăn/uống thực dưỡng nhiệt đới cho căn bếp Việt)
INSERT OR IGNORE INTO recipes (
  id, slug, name, servings, prep_time_minutes, ingredients_json, steps_json,
  yin_yang_note, five_element_balance, cooking_method, who_should_avoid,
  season, target_organs, health_goal, modern_evidence_note, source_id, reviewed_by, reviewed_at
) VALUES
  (
    'rec_com_gao_lut_ngam', 'com-gao-lut-ngam-mem', 'Cơm gạo lứt ngâm mềm', 3, 45,
    '["200g gạo lứt hạt dài","350-400ml nước sạch","1 nhúm nhỏ muối biển"]',
    '["Vo nhẹ gạo lứt 1-2 lần","Ngâm gạo với nước ấm khoảng 4-8 giờ rồi chắt bỏ nước ngâm","Thêm nước mới và nhúm muối nhỏ, nấu chín mềm","Ủ thêm 10 phút trước khi xới"]',
    'Trung tính làm trục nền cân bằng bữa ăn.', 'Thổ làm trung tâm', 'Nấu / ủ',
    'Người viêm loét dạ dày cấp nên nấu dạng cháo nhuyễn thay vì cơm hạt.', 'quanh năm', 'tỳ, vị',
    'Cung cấp tinh bột hấp thu chậm', 'Ngâm gạo giúp hạt mềm dễ nhai và hỗ trợ giảm một phần axit phytic.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'rec_sup_miso_wakame', 'sup-miso-wakame-rau-cu', 'Súp miso wakame rau củ thanh nhẹ', 2, 20,
    '["450ml nước lọc","40g củ cải trắng","40g cà rốt","3g rong biển wakame khô","1 thìa cà phê miso ủ 6-12 tháng","Hành lá cắt nhỏ"]',
    '["Ngâm mềm wakame 5 phút rồi cắt nhỏ","Nấu củ cải và cà rốt chín mềm trong 12 phút","Cho wakame vào đun thêm 2 phút rồi tắt bếp","Hòa tan miso với ít nước ấm rồi đổ vào nồi, rắc hành lá"]',
    'Ấm nhẹ, phù hợp vùng nhiệt đới khi pha loãng.', 'Thủy - Mộc - Thổ hài hòa', 'Nấu canh nhẹ',
    'Người tăng huyết áp, suy tim hoặc suy thận mạn cần giảm hoặc bỏ miso/rong biển.', 'quanh năm', 'tỳ, thận',
    'Hỗ trợ tiêu hóa nhẹ nhàng', 'Pha miso sau khi tắt bếp giữ trọn hương vị và men tự nhiên; lưu ý kiểm soát natri.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'rec_muoi_me_20_1', 'muoi-me-nhiet-doi-20-1', 'Muối mè nhiệt đới (tỷ lệ nhạt 20:1)', 10, 20,
    '["200g mè vàng nguyên vỏ","10g muối biển tự nhiên hạt mịn"]',
    '["Rửa sạch mè, để ráo nước","Rang muối riêng trên chảo khô cho ráo","Rang mè nhỏ lửa đảo đều tay đến khi thơm bùi, bóp nhẹ thấy vỡ","Trộn mè với muối rồi giã dập nhẹ 70-80% khi còn ấm"]',
    'Giảm mặn để tránh tính Dương gắt trong khí hậu nóng ẩm.', 'Thủy - Thổ', 'Rang khô & giã',
    'Người tăng huyết áp, phù nề hoặc suy thận cần giảm muối hơn nữa (30:1 - 35:1) hoặc bỏ muối.', 'quanh năm', 'can, thận',
    'Tạo hương vị bùi tự nhiên ít natri', 'Tỷ lệ nhạt giúp giảm tổng lượng NaCl nạp vào mỗi bữa.',
    'src_33_cau_hoi_td_2017', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'rec_chao_gao_lut_dau_do', 'chao-gao-lut-dau-do', 'Cháo gạo lứt đậu đỏ hạt nhỏ', 3, 50,
    '["100g gạo lứt","50g đậu đỏ hạt nhỏ","900ml nước sạch","1 nhúm muối biển"]',
    '["Ngâm riêng đậu đỏ qua đêm và gạo lứt 4 giờ","Ninh đậu đỏ 25 phút rồi cho gạo lứt vào nấu chín nhừ","Nêm nhạt trước khi tắt bếp"]',
    'Ấm, bổ nhẹ và dễ tiêu hóa.', 'Thổ - Thủy', 'Hầm chậm',
    'Người suy thận mạn cần kiểm soát lượng kali từ đậu đỏ.', 'mưa, se lạnh', 'tỳ, thận',
    'Bữa sáng nhẹ bụng, dễ tiêu', 'Kết hợp tinh bột nguyên cám và đạm thực vật giàu chất xơ hòa tan.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'rec_dau_hu_hap_nam', 'dau-hu-nigari-hap-nam-dong-co', 'Đậu hũ nigari hấp nấm đông cô gừng', 2, 20,
    '["200g đậu hũ muối nigari","4 tai nấm đông cô khô","3 lát gừng tươi","1 thìa cà phê tamari pha loãng","1 thìa cà phê dầu mè ép lạnh"]',
    '["Ngâm mềm nấm đông cô, cắt sợi","Cắt đậu hũ miếng vừa, xếp nấm và gừng lên trên","Hấp cách thủy 12 phút","Rưới tamari pha loãng và dầu mè sau khi tắt bếp"]',
    'Thanh mát kết hợp gừng ấm cân bằng.', 'Kim - Mộc - Thủy', 'Hấp',
    'Người dị ứng đậu nành hoặc cần kiêng muối chặt (giảm tamari).', 'quanh năm', 'tỳ, phế',
    'Bổ sung đạm thực vật ít dầu mỡ', 'Hấp giúp hạn chế oxy hóa chất béo so với chiên ngập dầu.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'rec_tempeh_ap_chao_sa', 'tempeh-ap-chao-sa-nghe', 'Tempeh áp chảo sả nghệ', 2, 20,
    '["150g tempeh cắt lát","1 cây sả băm","1/2 thìa cà phê bột nghệ","1 thìa cà phê dầu mè ép lạnh","1 thìa cà phê tamari pha loãng"]',
    '["Ướp nhẹ tempeh với nghệ và sả băm","Áp chảo lửa vừa với lớp dầu mè mỏng đến khi vàng nhẹ 2 mặt","Rưới tamari pha loãng rồi tắt bếp"]',
    'Ấm vừa, thơm dịu dễ ăn với cơm lứt.', 'Thổ - Kim', 'Áp chảo ít dầu',
    'Người dị ứng đậu nành tránh dùng.', 'quanh năm', 'tỳ, can',
    'Tăng đạm chất lượng cho bữa ăn thực dưỡng', 'Tempeh giữ trọn chất xơ hạt đậu và dễ tiêu hơn nhờ lên men.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'rec_rau_cu_luoc_sot_miso', 'rau-cu-luoc-cham-sot-miso-me', 'Rau củ theo mùa chấm sốt miso mè loãng', 2, 15,
    '["100g cà rốt","100g bông cải xanh","80g bí đỏ","1 thìa cà phê miso","1 thìa canh bơ mè hoặc mè giã","3 thìa canh nước ấm"]',
    '["Luộc hoặc hấp chín vừa cà rốt, bí đỏ và bông cải","Khuấy đều miso, mè và nước ấm thành sốt sệt nhẹ","Chấm ăn kèm khi rau còn ấm"]',
    'Đủ màu ngũ sắc, thanh dịu vùng nhiệt đới.', 'Đủ 5 hành cơ bản', 'Hấp / luộc',
    'Người cần hạn chế natri giảm bớt lượng miso trong sốt.', 'quanh năm', 'tỳ, can, phế',
    'Tăng chất xơ và vi khoáng mỗi bữa', 'Kết hợp chất béo tốt từ mè giúp hấp thu beta-carotene trong cà rốt và bí đỏ.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'rec_ke_bi_do_hat_sen', 'ke-nau-bi-do-hat-sen', 'Kê nấu bí đỏ hạt sen', 3, 35,
    '["100g hạt kê vàng","150g bí đỏ cắt khối","40g hạt sen tươi hoặc khô ngâm mềm","600ml nước sạch"]',
    '["Rửa sạch kê, ngâm 30 phút","Nấu hạt sen 15 phút rồi thêm kê và bí đỏ","Đun nhỏ lửa đến khi sánh mềm"]',
    'Ngọt dịu tự nhiên từ bí đỏ, không cần đường tinh luyện.', 'Thổ', 'Nấu mềm',
    'Người tiểu đường kiểm soát khẩu phần tinh bột theo chỉ định bác sĩ.', 'quanh năm', 'tỳ, tâm',
    'Bữa ăn nhẹ dịu giấc ngủ tối', 'Không dùng đường thêm giúp giảm đỉnh đường huyết so với chè ngọt.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'rec_canh_rong_bien_cu_cai', 'canh-rong-bien-cu-cai-trang', 'Canh rong biển củ cải trắng gừng', 2, 18,
    '["450ml nước lọc","80g củ cải trắng","3g wakame khô","2 lát gừng tươi","1 nhúm muối biển"]',
    '["Nấu củ cải trắng với gừng 12 phút cho ngọt nước","Thêm wakame ngâm nở đun 2 phút","Nêm nhạt rồi tắt bếp"]',
    'Thanh mát ngày nắng nóng.', 'Thủy - Kim', 'Nấu canh',
    'Người bệnh tuyến giáp nhạy cảm i-ốt hỏi bác sĩ trước khi dùng thường xuyên.', 'nắng nóng', 'phế, thận',
    'Bổ sung nước ấm và chất xơ hòa tan', 'Vị ngọt tự nhiên từ củ cải giảm nhu cầu nêm nhiều gia vị.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'rec_bun_gao_lut_tron_me', 'bun-gao-lut-tron-dau-me-rau-thom', 'Bún gạo lứt trộn dầu mè và rau thơm', 2, 15,
    '["120g bún gạo lứt khô","50g dưa leo bỏ ruột cắt sợi","50g cà rốt trụng chín","1 thìa canh dầu mè ép lạnh","1 thìa cà phê tamari pha loãng","Rau thơm theo mùa"]',
    '["Trụng mềm bún gạo lứt rồi để ráo","Trộn bún với dầu mè và tamari pha loãng","Thêm cà rốt, dưa leo và rau thơm dùng ngay"]',
    'Nhẹ bụng cho bữa trưa ngày nóng.', 'Mộc - Thổ', 'Trụng & trộn',
    'Người dị ứng mè thay bằng dầu ô liu ép lạnh.', 'nắng nóng', 'tỳ, can',
    'Đổi vị bữa trưa mà vẫn giữ tinh bột nguyên cám', 'Dễ áp dụng cho người mới chuyển từ bún trắng sang bún lứt.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'rec_ca_kho_nhe_gung_nghe', 'ca-kho-to-nhe-gung-nghe', 'Cá kho nhẹ gừng nghệ (ăn xen kẽ)', 3, 30,
    '["250g cá nục hoặc cá lóc tươi","1 củ nghệ nhỏ đập dập","1 nhánh gừng cắt sợi","1 thìa cà phê tamari","1 nhúm muối biển","100ml nước ấm"]',
    '["Làm sạch cá, ướp gừng nghệ và ít tamari 10 phút","Kho lửa nhỏ với nước ấm 15-20 phút không dùng đường cháy","Rắc tiêu nhẹ trước khi tắt bếp"]',
    'Đáp ứng nguyên tắc ăn xen kẽ bổ sung đạm lành mạnh.', 'Thủy - Thổ', 'Kho nhạt',
    'Người ăn thuần chay có thể thay bằng đậu hũ nigari hoặc tempeh; người cao huyết áp giảm mặn.', 'quanh năm', 'tỳ, thận',
    'Bổ sung đạm và omega-3 tự nhiên', 'Hóa giải nguy cơ thiếu đạm và B12 ở người ăn thực dưỡng kéo dài.',
    'src_33_cau_hoi_td_2017', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'rec_sup_bi_do_dau_ga', 'sup-bi-do-hat-dieu-dau-ga', 'Súp bí đỏ đậu gà sánh mịn', 3, 30,
    '["200g bí đỏ","100g đậu gà đã ngâm và nấu chín","450ml nước lọc","1 nhúm muối biển","Vài giọt dầu ô liu ép lạnh"]',
    '["Hấp hoặc nấu chín mềm bí đỏ","Xay mịn bí đỏ cùng đậu gà và nước ấm","Đun sôi lăn tăn lại, nêm nhạt và thêm vài giọt dầu ô liu"]',
    'Ấm áp, dễ nuốt và giàu năng lượng sạch.', 'Thổ', 'Nấu & xay mịn',
    'Người đầy hơi khi ăn đậu họ đậu nên ngâm kỹ đậu gà trước khi nấu.', 'mưa, tối mát', 'tỳ, vị',
    'Cung cấp đạm thực vật và beta-carotene', 'Thay thế kem sữa béo bão hòa bằng độ sánh tự nhiên của đậu gà.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'rec_canh_y_di_cu_sen', 'canh-y-di-cu-sen-taotau', 'Canh ý dĩ củ sen nấu ấm', 3, 45,
    '["50g ý dĩ (bo bo) ngâm mềm","120g củ sen cắt khoanh","1 củ cà rốt nhỏ","700ml nước lọc","1 nhúm muối biển"]',
    '["Ngâm ý dĩ 2 giờ cho nhanh mềm","Ninh ý dĩ với củ sen 30 phút","Thêm cà rốt nấu thêm 10 phút, nêm nhạt"]',
    'Thanh thấp nhẹ, phù hợp khí hậu ẩm.', 'Thổ - Kim', 'Hầm nhẹ',
    'Phụ nữ mang thai nên hỏi ý kiến chuyên môn trước khi dùng nhiều ý dĩ.', 'mùa mưa, ẩm', 'tỳ, phế',
    'Bổ sung ngũ cốc bản địa đa dạng', 'Đa dạng tinh bột nguyên hạt ngoài gạo lứt.',
    'src_nau_an_nhiet_doi_2014', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'rec_tra_gao_lut_rang', 'tra-gao-lut-rang-am', 'Trà gạo lứt rang uống ấm', 4, 15,
    '["30g gạo lứt khô","800ml nước lọc"]',
    '["Rang gạo lứt khô lửa nhỏ đến khi hạt thơm vàng nâu nhẹ","Cho gạo vào nồi cùng 800ml nước đun sôi nhỏ lửa 10 phút","Lọc lấy nước uống ấm từng ngụm trong ngày"]',
    'Ấm nhẹ, hỗ trợ thay thế nước ngọt có đường.', 'Thổ', 'Rang & hãm nước',
    'Không uống thay hoàn toàn nước lọc khi trời quá nóng hoặc đang mất nước.', 'quanh năm', 'tỳ, vị',
    'Tạo thói quen uống nước ấm dễ chịu', 'Giúp cắt giảm đồ uống nhiều đường tinh luyện hàng ngày.',
    'src_cot_tuy_td_2018', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  ),
  (
    'rec_tra_bancha_gung_loang', 'tra-bancha-gung-loang', 'Trà bancha gừng loãng', 2, 10,
    '["1 nhúm nhỏ lá trà bancha khô","2 lát gừng tươi mỏng","400ml nước nóng"]',
    '["Tráng nhanh lá trà bằng nước sôi","Hãm trà cùng gừng tươi trong 5 phút","Lọc uống ấm sau bữa ăn hoặc buổi sáng"]',
    'Ít caffeine, vị dịu dễ uống ấm.', 'Kim - Thổ', 'Hãm trà',
    'Người đang sốt cao, viêm loét dạ dày cấp đang đau rát nên giảm gừng.', 'sáng sớm, se lạnh', 'tỳ, phế',
    'Thức uống ấm nhẹ không đường', 'Thay thế trà sữa/cà phê nhiều đường vào buổi chiều.',
    'src_33_cau_hoi_td_2017', 'Ban biên tập Bếp Thực Dưỡng', '2026-12-23'
  );
