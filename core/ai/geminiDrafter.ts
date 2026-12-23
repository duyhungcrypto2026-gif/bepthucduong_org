import { GoogleGenAI } from '@google/genai';
import type { AiDrafterFn, AiEditorialDraft } from '../application/service';
import { ValidationError } from '../domain/errors';

/**
 * Server-side Gemini editorial assistant using @google/genai Interactions API.
 * Strictly synthesizes drafts ONLY from curated knowledge_units stored in the CMS.
 */
export function createGeminiDrafter(getApiKey: () => string | undefined): AiDrafterFn {
  return async ({ topic, conditionSlug, knowledgeUnits, sources }): Promise<AiEditorialDraft> => {
    const apiKey = getApiKey()?.trim();
    if (!apiKey) {
      throw new ValidationError(
        'Chưa cấu hình GEMINI_API_KEY trong Settings > Secrets để chạy trợ lý biên tập AI.'
      );
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const sourceMap = new Map(sources.map((s) => [s.id, s]));
    const formattedUnits = knowledgeUnits
      .map((ku, i) => {
        const src = sourceMap.get(ku.source_id);
        return `${i + 1}. [Lớp: ${ku.layer}] ${ku.title}\n   Tóm tắt: ${ku.summary}\n   Nguồn: ${src ? `${src.title} (${src.author}, ${src.year}, bản quyền: ${src.licence_status})` : ku.source_id} · Vị trí: ${ku.location}`;
      })
      .join('\n\n');

    const systemInstruction = `Bạn là trợ lý biên tập khoa học của chuyên trang Bếp Thực Dưỡng (bepthucduong.org).
Bốn nguyên tắc bắt buộc:
1. Chỉ tổng hợp và diễn đạt lại từ các "Đơn vị tri thức" được cung cấp bên dưới. Không bịa đặt nguồn, không sao chép nguyên văn sách có bản quyền.
2. Phân tách tuyệt đối ba lớp thông tin: (a) Theo y văn cổ, (b) Theo thực hành thực dưỡng, (c) Bằng chứng y học hiện đại. Không trộn lẫn để người đọc nhầm kinh nghiệm cổ là bằng chứng lâm sàng.
3. Mục tiêu là PHÒNG BỆNH và HỖ TRỢ DINH DƯỠNG, KHÔNG chữa bệnh. Tuyệt đối KHÔNG viết "chữa khỏi", "trị dứt điểm", "thay thế thuốc", "ngừng thuốc", "cam kết 100%", không cổ vũ chế độ ăn gạo lứt số 7 cực đoan.
4. Viết tiếng Việt có dấu tự nhiên, chuẩn mực, trang nhã, trung thực khoa học. Luôn có mục red_flags liệt kê rõ các dấu hiệu cần đi khám bác sĩ.`;

    const prompt = `Chủ đề bài viết: ${topic}
Chuyên mục bệnh lý liên quan: ${conditionSlug || 'Phòng bệnh mạn tính chung'}

Các đơn vị tri thức được phép sử dụng:
${formattedUnits}

Hãy tạo một bản nháp bài viết (ở trạng thái chờ chuyên gia rà soát) đúng theo cấu trúc JSON yêu cầu.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'Tiêu đề bài viết tiếng Việt rõ ràng, không giật gân.' },
            excerpt: { type: 'string', description: 'Đoạn mở đầu tóm tắt 2-3 câu.' },
            classic_section: { type: 'string', description: 'Lớp 1: Theo y văn cổ (có nhắc nguồn).' },
            practice_section: { type: 'string', description: 'Lớp 2: Theo thực hành thực dưỡng cân bằng.' },
            modern_section: { type: 'string', description: 'Lớp 3: Bằng chứng y học hiện đại và giới hạn.' },
            red_flags: { type: 'string', description: 'Dấu hiệu cảnh báo bắt buộc cần đi khám bác sĩ.' },
          },
          required: ['title', 'excerpt', 'classic_section', 'practice_section', 'modern_section', 'red_flags'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new Error('Gemini không trả về nội dung bản nháp.');
    }

    const parsed = JSON.parse(raw) as Partial<AiEditorialDraft>;
    if (!parsed.title || !parsed.classic_section || !parsed.modern_section) {
      throw new Error('Phản hồi bản nháp AI thiếu các trường bắt buộc.');
    }

    return {
      title: String(parsed.title),
      excerpt: String(parsed.excerpt ?? ''),
      classic_section: String(parsed.classic_section),
      practice_section: String(parsed.practice_section ?? ''),
      modern_section: String(parsed.modern_section),
      red_flags: String(parsed.red_flags ?? 'Nếu có triệu chứng bất thường hoặc bệnh nền tiến triển, hãy thăm khám bác sĩ chuyên khoa.'),
    };
  };
}
