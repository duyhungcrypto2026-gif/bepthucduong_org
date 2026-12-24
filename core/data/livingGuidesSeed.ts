import type { Guide } from '../domain/types';

const NOW = '2026-12-23T08:00:00.000Z';

export const DEFAULT_LIVING_GUIDE_DISCLAIMER =
  'Tài liệu chỉ phục vụ mục đích giáo dục dinh dưỡng và phòng bệnh chủ động, không thay thế chẩn đoán hay điều trị y khoa. Thực phẩm bảo vệ sức khỏe không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.';

export const SEED_LIVING_GUIDES: Guide[] = [
  {
    id: 'guide_gan_chuyen_hoa',
    slug: 'cam-nang-gan-nhiem-mo-chuyen-hoa',
    title: 'Cẩm Nang Bếp Thực Dưỡng: Gan Khỏe & Cân Bằng Chuyển Hóa',
    subtitle:
      'Tổng hợp nguyên tắc dinh dưỡng bảo vệ gan, cân bằng chất đạm – tinh bột – chất béo tốt và thực đơn thực dưỡng nhiệt đới an toàn.',
    condition_slug: 'roi-loan-chuyen-hoa',
    audience:
      'Người có nguy cơ gan nhiễm mỡ, mỡ máu cao, thừa mỡ bụng hoặc từng mệt mỏi, sụt cân khi ăn thực dưỡng thiếu đạm.',
    intro_markdown:
      'Gan là trung tâm điều phối chuyển hóa đạm, mỡ và đường của toàn cơ thể. Cuốn cẩm nang động này kết nối góc nhìn cân bằng Âm Dương của y văn cổ với khung bữa ăn thực dưỡng nhiệt đới và cơ chế phục hồi dinh dưỡng hiện đại — tuyệt đối không kiêng đạm cực đoan và không tự ý bỏ thuốc điều trị.',
    kitchen_checklist: [
      'Ưu tiên khung bữa ăn 50–60% ngũ cốc nguyên cám ngâm mềm, 25–30% rau củ theo mùa, 10–15% đạm sạch và 5% canh/súp nhạt.',
      'Ăn theo thứ tự rau luộc → đạm thực vật/cá nhỏ → tinh bột nguyên cám để làm êm đỉnh đường huyết.',
      'Thay dầu tinh luyện chiên đi chiên lại bằng dầu mè hoặc dầu ô liu ép lạnh dùng ở nhiệt vừa.',
      'Ngưng đồ uống nhiều đường tinh luyện, rượu bia và hạn chế ăn khuya sau 21 giờ.',
    ],
    rules: {
      include_articles_by_condition: true,
      include_foods_categories: [
        'ngũ cốc nguyên cám',
        'ngũ cốc',
        'đậu hạt',
        'đạm thực vật',
        'đạm lên men',
        'rau củ',
        'chất béo lành mạnh',
      ],
      include_recipe_slugs: [
        'com-gao-lut-ngam-mem',
        'dau-hu-nigari-hap-nam-dong-co',
        'tempeh-ap-chao-sa-nghe',
        'rau-cu-luoc-cham-sot-miso-me',
        'ca-kho-to-nhe-gung-nghe',
        'chao-gao-lut-dau-do-bi-do',
        'canh-cu-sen-hat-sen-nam-dong-co',
      ],
      max_articles: 20,
      max_recipes: 25,
    },
    who_should_avoid:
      'Người xơ gan mất bù, men gan tăng cấp tính, suy thận mạn (cần bác sĩ định mức đạm – kali – phospho), phụ nữ mang thai hoặc người đang sụt cân nhanh không áp dụng ăn kiêng hạn chế năng lượng.',
    disclaimer: DEFAULT_LIVING_GUIDE_DISCLAIMER,
    status: 'published',
    version_tag: 'v2026.12.23-init',
    last_content_hash: '',
    last_compiled_at: '',
    download_count: 0,
    reviewed_by: 'Ban biên tập Bếp Thực Dưỡng',
    reviewed_at: '2026-12-23',
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: 'guide_huyet_ap_natri',
    slug: 'cam-nang-kiem-soat-huyet-ap-natri',
    title: 'Bếp Thực Dưỡng Nhạt: Kiểm Soát Huyết Áp & Natri Cho Khí Hậu Việt Nam',
    subtitle:
      'Cách điều chỉnh muối mè tỷ lệ nhạt, pha loãng miso/tamari, uống nước theo quan sát cơ thể và giữ huyết áp ổn định mỗi ngày.',
    condition_slug: 'tang-huyet-ap',
    audience:
      'Người tiền tăng huyết áp, người trung niên – cao tuổi cần giảm mặn và gia đình muốn nấu ăn thanh vị theo khí hậu nóng ẩm.',
    intro_markdown:
      'Nhiều người hiểu nhầm thực dưỡng đồng nghĩa với ăn mặn bằng muối mè 10:1 hay nước tương đậm đặc. Trên thực tế, muối biển tự nhiên vẫn chứa khoảng 95% NaCl. Cuốn cẩm nang này giúp bạn áp dụng nguyên tắc Thân Thổ Bất Nhị để nấu nhạt ngon miệng, bảo vệ thành mạch và thận.',
    kitchen_checklist: [
      'Hạ dần lượng muối trong 2–3 tuần để vị giác thích nghi; muối mè dùng tỷ lệ nhạt 20:1 đến 35:1 hoặc mè rang không muối.',
      'Pha loãng miso ủ ngắn (6–12 tháng) sau khi tắt bếp và tính chung vào tổng lượng natri dưới 5g muối/ngày.',
      'Tạo vị ngọt thanh từ củ cải trắng, cà rốt, bí đỏ, nấm đông cô thay cho bột ngọt hay nước chấm mặn.',
      'Theo dõi huyết áp tại nhà đều đặn và quan sát màu nước tiểu vàng nhạt trong trẻo.',
    ],
    rules: {
      include_articles_by_condition: true,
      include_foods_categories: [
        'rau củ',
        'ngũ cốc nguyên cám',
        'ngũ cốc',
        'đậu hạt',
        'hạt có dầu',
        'hạt dầu',
        'rong biển',
      ],
      include_recipe_slugs: [
        'muoi-me-nhiet-doi-20-1',
        'sup-miso-wakame-rau-cu',
        'canh-rong-bien-cu-cai-trang',
        'rau-cu-luoc-cham-sot-miso-me',
        'com-gao-lut-ngam-mem',
        'chao-yen-mach-hat-sen-tao-do',
        'canh-bi-dao-hat-y-di',
      ],
      max_articles: 20,
      max_recipes: 25,
    },
    who_should_avoid:
      'Người tăng huyết áp đang dùng thuốc, suy tim, phù nề, xơ gan cổ trướng hoặc bệnh thận mạn cần kiểm soát chặt muối, miso, tamari, rong biển và lượng nước theo chỉ định bác sĩ. Tuyệt đối không tự ý ngưng thuốc huyết áp.',
    disclaimer: DEFAULT_LIVING_GUIDE_DISCLAIMER,
    status: 'published',
    version_tag: 'v2026.12.23-init',
    last_content_hash: '',
    last_compiled_at: '',
    download_count: 0,
    reviewed_by: 'Ban biên tập Bếp Thực Dưỡng',
    reviewed_at: '2026-12-23',
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: 'guide_duong_huyet_tieu_duong',
    slug: 'cam-nang-duong-huyet-tieu-duong',
    title: 'Ổn Định Đường Huyết & Phòng Ngừa Tiểu Đường Tuýp 2 Từ Bữa Cơm Hằng Ngày',
    subtitle:
      'Chiến lược chọn tinh bột nguyên hạt, phối hợp chất xơ – đạm thực vật và thứ tự ăn giúp làm êm đỉnh đường huyết sau bữa ăn.',
    condition_slug: 'phong-ngua-tieu-duong-type-2',
    audience:
      'Người tiền đái tháo đường, người có tiền sử gia đình tiểu đường tuýp 2 hoặc muốn kiểm soát cân nặng và năng lượng ổn định.',
    intro_markdown:
      'Không cần cắt bỏ hoàn toàn tinh bột hay nhịn đói khắc nghiệt. Chìa khóa phòng ngừa rối loạn đường huyết nằm ở chất lượng carbohydrate nguyên cám, lượng chất xơ hòa tan từ đậu hạt – rau xanh, nhai chậm và duy trì khối cơ đều đặn.',
    kitchen_checklist: [
      'Ngâm gạo lứt 4–8 giờ trước khi nấu và luân phiên cùng hạt kê, ý dĩ, đậu đỏ để đa dạng vi chất.',
      'Luôn kết hợp tinh bột cùng ít nhất 1 đĩa rau luộc/hấp và 1 phần đạm sạch trong cùng bữa ăn.',
      'Chia khẩu phần điều độ, không bỏ bữa rồi ăn bù quá nhiều vào buổi tối.',
      'Thay trà sữa, nước ngọt đóng chai bằng trà gạo lứt rang loãng hoặc nước ấm không đường.',
    ],
    rules: {
      include_articles_by_condition: true,
      include_foods_categories: ['ngũ cốc nguyên cám', 'ngũ cốc', 'đậu hạt', 'đạm thực vật', 'rau củ', 'hạt có dầu'],
      include_recipe_slugs: [
        'com-gao-lut-ngam-mem',
        'chao-gao-lut-dau-do',
        'dau-hu-nigari-hap-nam-dong-co',
        'tempeh-ap-chao-sa-nghe',
        'sup-bi-do-hat-dieu-dau-ga',
        'tra-gao-lut-rang-am',
        'chao-gao-lut-dau-do-bi-do',
      ],
      max_articles: 20,
      max_recipes: 25,
    },
    who_should_avoid:
      'Người đang điều trị bằng insulin hoặc thuốc hạ đường huyết tuyệt đối không tự ý ngưng hoặc thay đổi liều thuốc; cần theo dõi đường huyết mao mạch sát sao để tránh hạ đường huyết cấp.',
    disclaimer: DEFAULT_LIVING_GUIDE_DISCLAIMER,
    status: 'published',
    version_tag: 'v2026.12.23-init',
    last_content_hash: '',
    last_compiled_at: '',
    download_count: 0,
    reviewed_by: 'Ban biên tập Bếp Thực Dưỡng',
    reviewed_at: '2026-12-23',
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: 'guide_giam_viem_xuong_khop',
    slug: 'cam-nang-giam-viem-xuong-khop',
    title: 'Giảm Viêm Nền & Chăm Sóc Xương Khớp Bằng Thực Phẩm Toàn Phần',
    subtitle:
      'Hướng dẫn giảm tải phản ứng viêm mạn tính cấp độ thấp, đa dạng khoáng chất thực vật và ghi nhật ký theo dõi thực phẩm nhạy cảm.',
    condition_slug: 'viem-khop-va-gout',
    audience:
      'Người hay đau mỏi khớp khi trở trời, người muốn phòng ngừa gout và giảm viêm nền từ thói quen ăn uống hằng ngày.',
    intro_markdown:
      'Phản ứng viêm âm thầm kéo dài liên quan mật thiết đến đường tinh luyện, dầu chiên lại, rượu bia và thiếu vận động. Cẩm nang kết hợp nguyên tắc ôn ấm kinh lạc của Đông y, hướng dẫn thử nghiệm nhóm rau họ cà (Nightshades) và bằng chứng dinh dưỡng chống viêm hiện đại.',
    kitchen_checklist: [
      'Cắt giảm rượu bia, nước ngọt có fructose cao và thực phẩm siêu chế biến trong khẩu phần tuần.',
      'Ưu tiên thực phẩm giàu chất béo không bão hòa (mè rang, dầu ép lạnh, cá nhỏ ăn xen kẽ) và rau củ theo mùa.',
      'Người nhạy cảm đau khớp có thể thử tạm ngưng cà chua, cà tím, khoai tây 2–3 tuần để ghi nhận phản ứng cá nhân.',
      'Giữ ấm khớp khi thời tiết ẩm lạnh và duy trì vận động nhẹ nhàng phù hợp khả năng.',
    ],
    rules: {
      include_articles_by_condition: true,
      include_foods_categories: [
        'rau củ',
        'hạt có dầu',
        'hạt dầu',
        'chất béo lành mạnh',
        'ngũ cốc nguyên cám',
        'đậu hạt',
      ],
      include_recipe_slugs: [
        'canh-y-di-cu-sen-taotau',
        'ca-kho-to-nhe-gung-nghe',
        'tra-bancha-gung-loang',
        'rau-cu-luoc-cham-sot-miso-me',
        'ke-nau-bi-do-hat-sen',
        'canh-cu-sen-hat-sen-nam-dong-co',
      ],
      max_articles: 20,
      max_recipes: 25,
    },
    who_should_avoid:
      'Người đang đau khớp sưng nóng đỏ dữ dội, cơn gout cấp, sốt kèm đau khớp hoặc có bệnh tự miễn cần khám chuyên khoa cơ xương khớp; người suy thận hoặc tăng acid uric nặng cần hỏi bác sĩ về khẩu phần đậu hạt và cá.',
    disclaimer: DEFAULT_LIVING_GUIDE_DISCLAIMER,
    status: 'published',
    version_tag: 'v2026.12.23-init',
    last_content_hash: '',
    last_compiled_at: '',
    download_count: 0,
    reviewed_by: 'Ban biên tập Bếp Thực Dưỡng',
    reviewed_at: '2026-12-23',
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: 'guide_phong_benh_chu_dong',
    slug: 'cam-nang-phong-benh-chu-dong',
    title: 'Thoát Trạng Thái Giả Khỏe Mạnh & Phòng Bệnh Chủ Động Từ Căn Bếp',
    subtitle:
      'Lộ trình 3 bước giảm viêm nền, tự quan sát 7 dấu hiệu tự nhiên mỗi ngày và áp dụng bữa ăn thực dưỡng nhiệt đới dễ duy trì lâu dài.',
    condition_slug: 'phong-benh-chu-dong',
    audience:
      'Người làm việc căng thẳng, hay mệt mỏi, ngủ chập chờn dù xét nghiệm chưa vượt ngưỡng bệnh lý và gia đình muốn ăn uống phòng bệnh sớm.',
    intro_markdown:
      'Y học cổ truyền gọi nghệ thuật chăm sóc từ khi bệnh chưa thành hình là "Thượng công trị vị bệnh". Cẩm nang giúp bạn nhận diện sớm trạng thái giả khỏe mạnh (sub-health), thiết lập lại nhịp ăn – ngủ – vận động và xây nền dinh dưỡng vững chắc trước khi nghĩ tới bất kỳ loại đồ bổ nào.',
    kitchen_checklist: [
      'Bước 1: Loại bỏ 3 nguồn gây viêm phổ biến — nước ngọt có đường, đồ chiên ngập dầu công nghiệp và ăn khuya sau 21h.',
      'Bước 2: Duy trì 1–2 bữa/ngày theo khung thực dưỡng nhiệt đới cân bằng (đủ ngũ cốc, rau củ, đạm sạch, canh ấm).',
      'Bước 3: Đi bộ nhẹ 20–30 phút buổi sáng và tự theo dõi 7 dấu hiệu: giấc ngủ, khẩu vị, năng lượng, sắc diện, tiêu hóa, phân và nước tiểu.',
      'Giữ cân nặng an toàn, ăn đa dạng theo mùa và tuyệt đối tránh các chế độ ăn đơn điệu kéo dài.',
    ],
    rules: {
      include_articles_by_condition: true,
      include_foods_categories: [
        'ngũ cốc nguyên cám',
        'ngũ cốc',
        'đậu hạt',
        'đạm thực vật',
        'rau củ',
        'hạt có dầu',
        'chất béo lành mạnh',
      ],
      include_recipe_slugs: [
        'com-gao-lut-ngam-mem',
        'sup-miso-wakame-rau-cu',
        'chao-gao-lut-dau-do',
        'ke-nau-bi-do-hat-sen',
        'bun-gao-lut-tron-dau-me-rau-thom',
        'tra-gao-lut-rang-am',
        'tra-bancha-gung-loang',
      ],
      max_articles: 20,
      max_recipes: 25,
    },
    who_should_avoid:
      'Không dùng phương pháp phòng bệnh tại nhà để trì hoãn cấp cứu khi có đau tức ngực, khó thở, sụt cân nhanh không rõ nguyên nhân, đi tiêu ra máu hoặc sốt kéo dài. Không áp nóng ngoài da lên vùng viêm cấp, vết thương hở hay vùng mất cảm giác da.',
    disclaimer: DEFAULT_LIVING_GUIDE_DISCLAIMER,
    status: 'published',
    version_tag: 'v2026.12.23-init',
    last_content_hash: '',
    last_compiled_at: '',
    download_count: 0,
    reviewed_by: 'Ban biên tập Bếp Thực Dưỡng',
    reviewed_at: '2026-12-23',
    created_at: NOW,
    updated_at: NOW,
  },
];
