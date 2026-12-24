import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Download,
  FileText,
  Printer,
  UtensilsCrossed,
} from 'lucide-react';
import type { Condition, Guide } from '../../core/domain/types';
import { MedicalSafetyBanner } from '../components/EditorialParts';
import { api } from '../lib/api';

const TOPIC_FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'roi-loan-chuyen-hoa', label: 'Gan & Chuyển hóa' },
  { id: 'tang-huyet-ap', label: 'Huyết áp & Natri' },
  { id: 'phong-ngua-tieu-duong-type-2', label: 'Đường huyết' },
  { id: 'viem-khop-va-gout', label: 'Xương khớp' },
  { id: 'phong-benh-chu-dong', label: 'Phòng bệnh chủ động' },
] as const;

function topicLabelFor(conditionSlug: string): string {
  const match = TOPIC_FILTERS.find((f) => f.id === conditionSlug);
  return match ? match.label : 'Thực dưỡng phòng bệnh';
}

/**
 * Renders compiled Living Book Markdown safely via React elements (zero raw HTML injection).
 */
function SafeMarkdownReader({ markdown }: { markdown: string }) {
  const blocks = useMemo(() => {
    const lines = markdown.split(/\r?\n/);
    const elements: Array<
      | { type: 'h1' | 'h2' | 'h3' | 'quote' | 'p'; text: string }
      | { type: 'hr' }
      | { type: 'ul' | 'ol'; items: string[] }
      | { type: 'table'; headers: string[]; rows: string[][] }
    > = [];

    let i = 0;
    while (i < lines.length) {
      const line = lines[i].trim();
      if (!line) {
        i++;
        continue;
      }
      if (line === '---') {
        elements.push({ type: 'hr' });
        i++;
        continue;
      }
      if (line.startsWith('### ')) {
        elements.push({ type: 'h3', text: line.slice(4) });
        i++;
        continue;
      }
      if (line.startsWith('## ')) {
        elements.push({ type: 'h2', text: line.slice(3) });
        i++;
        continue;
      }
      if (line.startsWith('# ')) {
        elements.push({ type: 'h1', text: line.slice(2) });
        i++;
        continue;
      }
      if (line.startsWith('> ')) {
        elements.push({ type: 'quote', text: line.slice(2) });
        i++;
        continue;
      }
      if (line.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|---')) {
        const headers = line
          .split('|')
          .slice(1, -1)
          .map((c) => c.trim());
        i += 2;
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          rows.push(
            lines[i]
              .trim()
              .split('|')
              .slice(1, -1)
              .map((c) => c.trim())
          );
          i++;
        }
        elements.push({ type: 'table', headers, rows });
        continue;
      }
      if (line.startsWith('- ')) {
        const items: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith('- ')) {
          items.push(lines[i].trim().slice(2).replace(/^\[ \]\s*/, ''));
          i++;
        }
        elements.push({ type: 'ul', items });
        continue;
      }
      if (/^\d+\.\s+/.test(line)) {
        const items: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i++;
        }
        elements.push({ type: 'ol', items });
        continue;
      }
      elements.push({ type: 'p', text: line });
      i++;
    }
    return elements;
  }, [markdown]);

  const renderInline = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-semibold text-[#1B1A17]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={idx} className="font-mono text-xs bg-[#F2EFE7] px-1.5 py-0.5 rounded text-[#1B4D3E]">
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <em key={idx} className="italic text-[#4A463E]">
            {part.slice(1, -1)}
          </em>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <div className="space-y-4 text-sm sm:text-base text-[#1B1A17] leading-[1.8]">
      {blocks.map((block, idx) => {
        if (block.type === 'h1') {
          return (
            <h2 key={idx} className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B1A17] pt-2">
              {block.text}
            </h2>
          );
        }
        if (block.type === 'h2') {
          return (
            <h3
              key={idx}
              className="font-serif text-xl sm:text-2xl font-semibold text-[#1B4D3E] pt-5 border-t border-[#ECE8DF]"
            >
              {block.text}
            </h3>
          );
        }
        if (block.type === 'h3') {
          return (
            <h4 key={idx} className="font-serif text-lg font-semibold text-[#1B1A17] pt-3">
              {block.text}
            </h4>
          );
        }
        if (block.type === 'quote') {
          return (
            <p key={idx} className="font-serif italic text-base text-[#4A463E] py-2 border-y border-[#ECE8DF]">
              {renderInline(block.text)}
            </p>
          );
        }
        if (block.type === 'hr') {
          return <hr key={idx} className="border-[#DDD7CA] my-6" />;
        }
        if (block.type === 'ul') {
          return (
            <ul key={idx} className="list-disc pl-5 space-y-2 text-[#1B1A17]">
              {block.items.map((item, i) => (
                <li key={i}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol key={idx} className="list-decimal pl-5 space-y-2 text-[#1B1A17]">
              {block.items.map((item, i) => (
                <li key={i}>{renderInline(item)}</li>
              ))}
            </ol>
          );
        }
        if (block.type === 'table') {
          return (
            <div key={idx} className="overflow-x-auto border border-[#DDD7CA] rounded-md">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-[#F2EFE7] text-[#1B1A17]">
                  <tr>
                    {block.headers.map((h, i) => (
                      <th key={i} className="px-3 py-2.5 font-semibold border-b border-[#DDD7CA]">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DF] bg-white">
                  {block.rows.map((row, ri) => (
                    <tr key={ri}>
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-3 py-2.5 align-top text-[#4A463E]">
                          {renderInline(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (block.type === 'p') {
          return (
            <p key={idx} className="max-w-prose">
              {renderInline(block.text)}
            </p>
          );
        }
        return null;
      })}
    </div>
  );
}

export function GuidesLibraryPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [guides, setGuides] = useState<Guide[]>([]);
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getGuides()
      .then((res) => setGuides(res.guides))
      .catch((err) => setError(err instanceof Error ? err.message : 'Không thể tải danh sách tài liệu.'))
      .finally(() => setLoading(false));
  }, []);

  const filteredGuides = useMemo(() => {
    if (topicFilter === 'all') return guides;
    return guides.filter((g) => g.condition_slug === topicFilter);
  }, [guides, topicFilter]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-10">
      <header className="space-y-3 border-b border-[#DDD7CA] pb-7">
        <div className="text-xs font-mono text-[#57534A]">THƯ VIỆN TÀI LIỆU ĐỘNG MIỄN PHÍ</div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1B1A17] text-balance">
          Cẩm nang thực dưỡng &amp; phòng bệnh tự động cập nhật
        </h1>
        <p className="text-[#4A463E] max-w-3xl leading-relaxed">
          Tài liệu sống — luôn tự động tổng hợp bài viết đã xuất bản, bảng thực phẩm và công thức mới nhất từ
          bepthucduong.org khi bạn mở bản in A4 hoặc tải về, kèm mã phiên bản minh bạch và cảnh báo an toàn đầy đủ.
        </p>
      </header>

      <MedicalSafetyBanner />

      {/* Interactive Topic Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#E5E0D5] rounded-md w-fit">
        {TOPIC_FILTERS.map((tab) => {
          const active = topicFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTopicFilter(tab.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'bg-white text-[#1B1A17] shadow-xs' : 'text-[#57534A] hover:text-[#1B1A17]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="py-12 text-sm text-[#57534A]">Đang tải thư viện cẩm nang động…</div>
      ) : error ? (
        <div className="py-8 text-sm text-[#8C2D19]">{error}</div>
      ) : filteredGuides.length === 0 ? (
        <div className="py-10 text-sm text-[#57534A] border-y border-[#DDD7CA]">
          Chưa có cẩm nang nào trong chủ đề đang chọn.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredGuides.map((guide) => (
            <article
              key={guide.id}
              className="bg-white border border-[#DDD7CA] rounded-md p-6 flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <div className="text-xs text-[#57534A] flex flex-wrap items-center gap-2 tabular-nums">
                  <span className="font-medium text-[#1B4D3E]">{topicLabelFor(guide.condition_slug)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{guide.version_tag}</span>
                  <span aria-hidden="true">·</span>
                  <span>{guide.download_count} lượt tải</span>
                  <span aria-hidden="true">·</span>
                  <span>Rà soát {guide.reviewed_at}</span>
                </div>

                <div className="space-y-2">
                  <h2
                    onClick={() => onNavigate(`/tai-lieu-mien-phi/${guide.slug}`)}
                    className="font-serif text-2xl font-semibold text-[#1B1A17] hover:text-[#1B4D3E] transition-colors cursor-pointer"
                  >
                    {guide.title}
                  </h2>
                  <p className="text-sm text-[#4A463E] leading-relaxed">{guide.subtitle}</p>
                </div>

                <p className="text-xs text-[#4A463E] leading-relaxed border-t border-[#ECE8DF] pt-3">
                  <strong className="text-[#1B1A17]">Đối tượng phù hợp:</strong> {guide.audience}
                </p>

                <div className="p-3.5 bg-[#FDF2F0] border border-[#E6B8AF] rounded text-xs text-[#7F2315] flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-[#8C2D19]" aria-hidden="true" />
                  <div>
                    <strong className="font-semibold">Đối tượng cần thận trọng: </strong>
                    {guide.who_should_avoid}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-[#ECE8DF]">
                <button
                  type="button"
                  onClick={() => onNavigate(`/tai-lieu-mien-phi/${guide.slug}`)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Đọc trực tuyến</span>
                </button>

                <a
                  href={api.getGuideDownloadUrl(guide.slug, 'print')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#1B1A17] bg-[#F8F6F1] border border-[#CFC8B9] hover:border-[#1B4D3E] hover:text-[#1B4D3E] rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Lưu PDF (A4)</span>
                </a>

                <a
                  href={api.getGuideDownloadUrl(guide.slug, 'md')}
                  download
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#57534A] hover:text-[#1B1A17] border border-[#DDD7CA] hover:border-[#B8B0A0] rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tải Markdown (.md)</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Soft Editorial Cross-links */}
      <section className="bg-[#F2EFE7] border border-[#DDD7CA] rounded-md p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-xs font-medium text-[#1B4D3E]">Cá nhân hóa theo thể trạng</div>
          <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">
            Chưa rõ nên bắt đầu từ cuốn cẩm nang nào?
          </h2>
          <p className="text-sm text-[#4A463E] leading-relaxed">
            Bạn có thể làm bài trắc nghiệm thiên hướng thể trạng ngay trên trình duyệt hoặc lọc trực tiếp món ăn hợp
            khẩu vị và mục tiêu sức khoẻ.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('/cong-cu')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Làm trắc nghiệm thể trạng</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/cong-thuc')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-[#1B1A17] bg-white border border-[#CFC8B9] hover:border-[#1B4D3E] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Xem kho công thức</span>
          </button>
        </div>
      </section>
    </div>
  );
}

export function GuidePreviewPage({
  slug,
  onNavigate,
}: {
  slug: string;
  onNavigate: (path: string) => void;
}) {
  const [data, setData] = useState<{
    guide: Guide;
    condition: Condition | null;
    versionTag: string;
    contentHash: string;
    compiledAt: string;
    counts: {
      articles: number;
      recipes: number;
      foods: number;
      knowledgeUnits: number;
      sources: number;
    };
    markdown: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    setData(null);
    api
      .getGuideDetail(slug)
      .then((res) => setData(res))
      .catch((err) => setError(err instanceof Error ? err.message : 'Không tìm thấy tài liệu cẩm nang.'));
  }, [slug]);

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-16 space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-[#1B1A17]">Không tìm thấy tài liệu</h1>
        <p className="text-[#57534A]">{error}</p>
        <button
          type="button"
          onClick={() => onNavigate('/tai-lieu-mien-phi')}
          className="text-sm font-medium text-[#1B4D3E] hover:underline cursor-pointer"
        >
          ← Quay lại Thư viện Tài liệu Miễn Phí
        </button>
      </div>
    );
  }

  if (!data) {
    return <div className="max-w-4xl mx-auto px-6 py-16 text-sm text-[#57534A]">Đang tổng hợp phiên bản mới nhất…</div>;
  }

  const { guide, condition, versionTag, compiledAt, counts, markdown } = data;

  return (
    <article className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('/tai-lieu-mien-phi')}
          className="inline-flex items-center gap-2 text-sm text-[#57534A] hover:text-[#1B1A17] cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Quay lại Thư viện Tài liệu Miễn Phí</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={api.getGuideDownloadUrl(guide.slug, 'print')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Lưu PDF (khổ A4)</span>
          </a>

          <a
            href={api.getGuideDownloadUrl(guide.slug, 'md')}
            download
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#1B1A17] bg-white border border-[#CFC8B9] hover:border-[#1B4D3E] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tải Markdown (.md)</span>
          </a>
        </div>
      </div>

      <header className="space-y-4 border-b border-[#DDD7CA] pb-7 max-w-4xl">
        <div className="text-xs text-[#57534A] flex flex-wrap items-center gap-2 tabular-nums">
          <span className="font-medium text-[#1B4D3E]">{topicLabelFor(guide.condition_slug)}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">Phiên bản {versionTag}</span>
          <span aria-hidden="true">·</span>
          <span>Tổng hợp {compiledAt.slice(0, 10)}</span>
          <span aria-hidden="true">·</span>
          <span>Rà soát {guide.reviewed_at}</span>
        </div>

        <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#1B1A17] leading-tight text-balance">
          {guide.title}
        </h1>

        <p className="text-lg text-[#4A463E] leading-relaxed max-w-prose">{guide.subtitle}</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-8">
          <div className="bg-white border border-[#DDD7CA] rounded-md p-6 sm:p-8">
            <SafeMarkdownReader markdown={markdown} />
          </div>

          {/* Soft CTA to /cong-cu, /thu-vien, /cong-thuc */}
          <section className="bg-[#F2EFE7] border border-[#DDD7CA] rounded-md p-6 sm:p-7 space-y-5">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[#1B4D3E]">Bước tiếp theo trên bepthucduong.org</div>
              <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">
                Cá nhân hóa thực đơn theo thể trạng &amp; nguyên liệu sẵn có
              </h2>
              <p className="text-sm text-[#4A463E] leading-relaxed">
                Sử dụng các công cụ miễn phí bên dưới để chọn món ăn phù hợp mùa vụ, khẩu vị và tình trạng sức khoẻ
                của gia đình bạn.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => onNavigate('/cong-cu')}
                className="bg-white border border-[#DDD7CA] hover:border-[#1B4D3E] rounded-md p-4 text-left space-y-2 transition-colors cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#1B4D3E]" aria-hidden="true" />
                <div className="font-serif text-base font-semibold text-[#1B1A17]">Trắc nghiệm thể trạng</div>
                <p className="text-xs text-[#57534A] leading-relaxed">
                  Tự đối chiếu thiên hướng hàn — nhiệt và thực đơn theo mùa trên trình duyệt.
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/thu-vien')}
                className="bg-white border border-[#DDD7CA] hover:border-[#1B4D3E] rounded-md p-4 text-left space-y-2 transition-colors cursor-pointer"
              >
                <FileText className="w-4 h-4 text-[#7C4D1E]" aria-hidden="true" />
                <div className="font-serif text-base font-semibold text-[#1B1A17]">Thư viện thực phẩm</div>
                <p className="text-xs text-[#57534A] leading-relaxed">
                  Tra cứu tính vị, thang Âm Dương, Ngũ Hành và cảnh báo tương tác dược thảo.
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/cong-thuc')}
                className="bg-white border border-[#DDD7CA] hover:border-[#1B4D3E] rounded-md p-4 text-left space-y-2 transition-colors cursor-pointer"
              >
                <UtensilsCrossed className="w-4 h-4 text-[#1B4D3E]" aria-hidden="true" />
                <div className="font-serif text-base font-semibold text-[#1B1A17]">Kho công thức bếp Việt</div>
                <p className="text-xs text-[#57534A] leading-relaxed">
                  Xem chi tiết nguyên liệu, các bước nấu và đối tượng cần thận trọng.
                </p>
              </button>
            </div>
          </section>
        </div>

        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-[#F2EFE7] border border-[#DDD7CA] rounded-md p-5 space-y-4 text-xs sticky top-24">
            <div className="font-mono text-[#57534A]">THÔNG TIN PHIÊN BẢN ĐỘNG</div>
            <dl className="space-y-2.5 tabular-nums">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#57534A]">Mã phiên bản</dt>
                <dd className="font-mono font-medium text-[#1B1A17]">{versionTag}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#57534A]">Bài viết đã xuất bản</dt>
                <dd className="font-medium text-[#1B1A17]">{counts.articles}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#57534A]">Công thức tổng hợp</dt>
                <dd className="font-medium text-[#1B1A17]">{counts.recipes}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#57534A]">Thực phẩm nền</dt>
                <dd className="font-medium text-[#1B1A17]">{counts.foods}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#57534A]">Nguồn tham chiếu</dt>
                <dd className="font-medium text-[#1B1A17]">{counts.sources}</dd>
              </div>
            </dl>

            <div className="pt-3 border-t border-[#DDD7CA] space-y-2">
              <a
                href={api.getGuideDownloadUrl(guide.slug, 'print')}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-md transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mở bản in / Lưu PDF (A4)</span>
              </a>
              <a
                href={api.getGuideDownloadUrl(guide.slug, 'md')}
                download
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-[#1B1A17] bg-white border border-[#CFC8B9] hover:border-[#1B4D3E] rounded-md transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tải tệp Markdown (.md)</span>
              </a>
            </div>

            {condition && (
              <div className="pt-3 border-t border-[#DDD7CA] space-y-1.5">
                <div className="text-[#57534A]">Chủ đề liên kết</div>
                <button
                  type="button"
                  onClick={() => onNavigate(`/phong-benh#${condition.slug}`)}
                  className="text-left font-medium text-[#1B4D3E] hover:underline cursor-pointer"
                >
                  {condition.name} →
                </button>
              </div>
            )}

            <div className="pt-3 border-t border-[#DDD7CA] text-[11px] text-[#6B3F0E] leading-relaxed">
              {guide.disclaimer}
            </div>
          </div>
        </aside>
      </div>
    </article>
  );
}
