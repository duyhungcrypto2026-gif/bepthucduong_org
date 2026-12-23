import { MedicalSafetyBanner } from '../components/EditorialParts';

type TrustSlug = 'gioi-thieu' | 'quy-trinh-bien-tap' | 'mien-tru-trach-nhiem' | 'chinh-sach-rieng-tu' | 'lien-he';

export function StaticTrustPage({ slug, onNavigate }: { slug: TrustSlug; onNavigate: (path: string) => void }) {
  const content: Record<TrustSlug, { kicker: string; title: string; sections: Array<{ heading: string; body: string }> }> = {
    'gioi-thieu': {
      kicker: 'MINH BẠCH TỔ CHỨC',
      title: 'Giới thiệu Ban biên tập Bếp Thực Dưỡng',
      sections: [
        {
          heading: 'Sứ mệnh chuyên trang',
          body: 'bepthucduong.org được xây dựng như một thư viện kiến thức ăn uống thực dưỡng phòng bệnh mạn tính bằng tiếng Việt, kết nối tinh hoa y văn phương Đông (Hoàng Đế Nội Kinh, Tuệ Tĩnh, Hải Thượng Lãng Ông, Lý Thời Trân) với bằng chứng dinh dưỡng hiện đại.',
        },
        {
          heading: 'Cơ cấu thẩm định chuyên môn',
          body: 'Mọi bài viết và hồ sơ dược thảo trước khi xuất bản chính thức đều phải qua quy trình ghi nhận nguồn gốc, kiểm tra bộ lọc an toàn YMYL và xác nhận bởi người rà soát. Chúng tôi khuyến nghị và ưu tiên sự tham gia rà soát của bác sĩ, dược sĩ và nhà nghiên cứu Hán Nôm cho các chuyên mục bệnh lý và nguyên tác cổ.',
        },
      ],
    },
    'quy-trinh-bien-tap': {
      kicker: 'CHUẨN MỰC BIÊN TẬP YMYL',
      title: 'Quy trình biên tập, trích dẫn & kiểm duyệt 4 bước',
      sections: [
        {
          heading: '1. Mọi tri thức đều có nguồn & rõ bản quyền',
          body: 'Không xuất bản nội dung thiếu nguồn. Nguyên tác chữ Hán cổ thuộc phạm vi công cộng có thể trích ngắn kèm nguồn; bản dịch tiếng Việt hiện đại và sách của các tác giả thực dưỡng còn bản quyền chỉ được đọc tham khảo, diễn đạt lại bằng ngôn từ độc lập và ghi chú rõ ràng.',
        },
        {
          heading: '2. Phân tách tuyệt đối ba lớp thông tin',
          body: 'Mỗi chủ đề phòng bệnh luôn tách rõ: (a) Theo y văn cổ, (b) Theo thực hành thực dưỡng và (c) Bằng chứng y học hiện đại. Người đọc luôn biết rõ đâu là kinh nghiệm truyền thống và đâu là khuyến nghị có thử nghiệm lâm sàng.',
        },
        {
          heading: '3. Bộ lọc tự động YMYL & Khoá nút xuất bản',
          body: 'Hệ thống kiểm tra tự động chặn các cụm từ phóng đại như "chữa khỏi", "trị dứt điểm", "thay thế thuốc", "ngừng thuốc" hay cổ vũ chế độ ăn gạo lứt số 7 cực đoan. Nút xuất bản bị khoá nếu thiếu tên Người rà soát hoặc không đạt chuẩn YMYL.',
        },
        {
          heading: '4. Nguyên tắc sử dụng trợ lý AI',
          body: 'Trợ lý AI trong khu quản trị chỉ được phép tổng hợp từ các đơn vị tri thức đã nhập sẵn trong hệ thống, luôn tạo bản nháp ở trạng thái chờ duyệt (review) và không bao giờ tự động xuất bản.',
        },
      ],
    },
    'mien-tru-trach-nhiem': {
      kicker: 'AN TOÀN NGƯỜI ĐỌC',
      title: 'Miễn trừ trách nhiệm y khoa',
      sections: [
        {
          heading: 'Chỉ phục vụ tham khảo & phòng bệnh bằng dinh dưỡng',
          body: 'Toàn bộ thông tin trên bepthucduong.org — bao gồm hồ sơ thực phẩm, dược thảo, công thức nấu ăn, bài viết chuyên đề và bài trắc nghiệm thiên hướng thể trạng — chỉ mang tính chất giáo dục dinh dưỡng và tham khảo, không cấu thành lời khuyên y khoa cá nhân, chẩn đoán hay chỉ định điều trị.',
        },
        {
          heading: 'Tuyệt đối không tự ý bỏ thuốc',
          body: 'Người đang mắc bệnh mạn tính (tăng huyết áp, đái tháo đường, rối loạn mỡ máu, bệnh thận, tuyến giáp, ung thư…) cần tuân thủ phác đồ và lịch tái khám của bác sĩ chuyên khoa. Không tự ý thay đổi liều thuốc khi thay đổi chế độ ăn.',
        },
        {
          heading: 'Cảnh báo chế độ ăn cực đoan',
          body: 'Bếp Thực Dưỡng không ủng hộ chế độ ăn chỉ gồm gạo lứt muối mè (số 7) hoặc các hình thức nhịn ăn kéo dài thiếu giám sát y tế do nguy cơ suy dinh dưỡng nặng và rối loạn điện giải.',
        },
      ],
    },
    'chinh-sach-rieng-tu': {
      kicker: 'BẢO VỆ QUYỀN RIÊNG TƯ',
      title: 'Chính sách riêng tư',
      sections: [
        {
          heading: 'Không thu thập dữ liệu sức khoẻ định danh',
          body: 'Bếp Thực Dưỡng không yêu cầu đăng ký tài khoản độc giả và không thu thập hồ sơ bệnh án hay thông tin sức khoẻ gắn danh tính cá nhân.',
        },
        {
          heading: 'Trắc nghiệm thể trạng chạy phía trình duyệt',
          body: 'Bài trắc nghiệm thiên hướng thể trạng được tính toán hoàn toàn ngay trên trình duyệt của bạn. Dữ liệu không được gửi về máy chủ trừ khi bạn chủ động nhấn nút "Lưu ẩn danh thống kê", và ngay cả khi đó chỉ lưu duy nhất điểm số tổng hợp không kèm địa chỉ IP hay thông tin cá nhân.',
        },
        {
          heading: 'Không cookie quảng cáo',
          body: 'Trang không sử dụng cookie theo dõi quảng cáo của bên thứ ba. Phân tích lượt truy cập (nếu có) chỉ dùng số liệu tổng hợp ẩn danh.',
        },
      ],
    },
    'lien-he': {
      kicker: 'KẾT NỐI & HIỆU ĐÍNH',
      title: 'Liên hệ Ban biên tập & Đóng góp chuyên môn',
      sections: [
        {
          heading: 'Mời cộng tác rà soát chuyên môn',
          body: 'Chúng tôi luôn trân trọng ý kiến hiệu đính từ bác sĩ, dược sĩ, chuyên gia dinh dưỡng và người nghiên cứu Hán Nôm nhằm giúp kho tri thức ngày càng chuẩn xác, khách quan và an toàn hơn cho cộng đồng.',
        },
        {
          heading: 'Thông tin phản hồi nội dung & bản quyền',
          body: 'Mọi góp ý về sai sót y học, yêu cầu cập nhật nguồn trích dẫn hoặc khiếu nại bản quyền xin gửi về hộp thư biên tập của dự án bepthucduong.org. Các phản hồi về an toàn nội dung sức khoẻ sẽ được ưu tiên xem xét và cập nhật vào nhật ký hiệu đính.',
        },
      ],
    },
  };

  const doc = content[slug];

  return (
    <div className="max-w-4xl mx-auto px-6 py-10 space-y-8">
      <header className="space-y-3 border-b border-[#DDD7CA] pb-6">
        <div className="text-xs font-mono text-[#57534A]">{doc.kicker}</div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1B1A17]">{doc.title}</h1>
      </header>

      <MedicalSafetyBanner />

      <div className="space-y-6">
        {doc.sections.map((sec) => (
          <section key={sec.heading} className="bg-white border border-[#DDD7CA] rounded-md p-6 space-y-2.5">
            <h2 className="font-serif text-xl font-semibold text-[#1B1A17]">{sec.heading}</h2>
            <p className="text-sm sm:text-base text-[#4A463E] leading-relaxed max-w-prose">{sec.body}</p>
          </section>
        ))}
      </div>

      <div className="pt-4">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="text-sm font-medium text-[#1B4D3E] hover:underline cursor-pointer"
        >
          ← Trở về Trang chủ
        </button>
      </div>
    </div>
  );
}

export function NotFoundPage({ path, onNavigate }: { path: string; onNavigate: (path: string) => void }) {
  return (
    <div className="max-w-3xl mx-auto px-6 py-24 space-y-6">
      <div className="text-xs font-mono text-[#57534A]">HTTP 404 · KHÔNG TÌM THẤY TRANG</div>
      <h1 className="font-serif text-4xl font-semibold text-[#1B1A17]">
        Đường dẫn này không tồn tại trên Bếp Thực Dưỡng
      </h1>
      <p className="text-[#4A463E] leading-relaxed">
        Không tìm thấy nội dung tại <code className="font-mono text-xs bg-[#ECE8DF] px-1.5 py-0.5 rounded">{path}</code>.
        Bạn có thể quay về trang chủ hoặc sử dụng công cụ tìm kiếm không dấu để tra cứu thực phẩm, công thức và bài viết.
      </p>
      <div className="flex flex-wrap gap-4 pt-2">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-md cursor-pointer"
        >
          Về Trang chủ
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/tim-kiem')}
          className="px-5 py-2.5 text-sm font-medium text-[#1B1A17] bg-white border border-[#CFC8B9] hover:border-[#1B4D3E] rounded-md cursor-pointer"
        >
          Mở trang tìm kiếm
        </button>
      </div>
    </div>
  );
}
