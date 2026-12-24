import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowRight, BookOpen, Compass, UtensilsCrossed } from 'lucide-react';
import type { Article, Condition, Source } from '../../core/domain/types';
import { MedicalSafetyBanner, formatLicenceStatus } from '../components/EditorialParts';
import { api } from '../lib/api';

export function ConditionsPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [conditions, setConditions] = useState<Condition[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [selectedCondition, setSelectedCondition] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.listConditions(), api.listArticles()])
      .then(([cRes, aRes]) => {
        setConditions(cRes.items);
        setArticles(aRes.items);

        const hashSlug = decodeURIComponent(window.location.hash.replace(/^#/, ''));
        if (hashSlug && cRes.items.some((c) => c.slug === hashSlug)) {
          setSelectedCondition(hashSlug);
          window.setTimeout(() => {
            const el = document.getElementById(hashSlug);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 80);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredArticles = selectedCondition
    ? articles.filter((a) => a.condition_slug === selectedCondition)
    : articles;

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-12">
      <header className="space-y-3 border-b border-[#DDD7CA] pb-6">
        <div className="text-xs font-mono text-[#57534A]">PHÒNG BỆNH MẠN TÍNH BẰNG DINH DƯỠNG</div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1B1A17] text-balance">
          Kiến thức ăn uống phòng bệnh mạn tính
        </h1>
        <p className="text-[#4A463E] max-w-3xl leading-relaxed">
          Mỗi chủ đề và bài viết đều tách bạch ba lớp thông tin: (a) Theo y văn cổ, (b) Theo thực hành thực dưỡng và
          (c) Bằng chứng y học hiện đại, kèm mục bắt buộc &ldquo;Dấu hiệu cần đi khám&rdquo;.
        </p>
      </header>

      <MedicalSafetyBanner />

      {loading ? (
        <div className="py-12 text-sm text-[#57534A]">Đang tải danh mục phòng bệnh…</div>
      ) : (
        <>
          {/* Conditions Overview Grid */}
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-serif text-2xl font-semibold text-[#1B1A17] tabular-nums">
                01. Nhóm bệnh mạn tính &amp; phòng bệnh trọng tâm ({conditions.length})
              </h2>
              {selectedCondition && (
                <button
                  type="button"
                  onClick={() => setSelectedCondition('')}
                  className="text-xs font-medium text-[#1B4D3E] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  Hiển thị tất cả bài viết
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {conditions.map((cond) => {
                const isSelected = selectedCondition === cond.slug;
                return (
                  <article
                    key={cond.id}
                    id={cond.slug}
                    className={`scroll-mt-24 bg-white border rounded-md p-6 space-y-4 transition-colors ${
                      isSelected ? 'border-[#1B4D3E]' : 'border-[#DDD7CA]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-serif text-2xl font-semibold text-[#1B1A17]">{cond.name}</h3>
                        <p className="text-sm text-[#4A463E] mt-1 leading-relaxed">{cond.summary}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedCondition(isSelected ? '' : cond.slug)}
                        className={`px-3 py-1.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 cursor-pointer ${
                          isSelected
                            ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                            : 'bg-[#F8F6F1] text-[#1B1A17] border-[#CFC8B9] hover:border-[#1B4D3E]'
                        }`}
                      >
                        {isSelected ? 'Đang lọc bài' : 'Lọc bài viết'}
                      </button>
                    </div>

                    <div className="space-y-2.5 text-xs text-[#4A463E] border-t border-[#ECE8DF] pt-3">
                      <p>
                        <strong className="text-[#1B1A17]">Y văn cổ:</strong> {cond.classic_view}
                      </p>
                      <p>
                        <strong className="text-[#1B1A17]">Thực hành thực dưỡng:</strong> {cond.practice_view}
                      </p>
                      <p>
                        <strong className="text-[#1B4D3E]">Bằng chứng hiện đại:</strong> {cond.evidence_summary}
                      </p>
                    </div>

                    <div className="p-3.5 bg-[#FDF2F0] border border-[#E6B8AF] rounded text-xs text-[#7F2315] flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-[#8C2D19]" aria-hidden="true" />
                      <div>
                        <strong className="font-semibold">Dấu hiệu cần đi khám ngay: </strong>
                        {cond.red_flags}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Published Articles List */}
          <section className="space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-[#1B1A17] tabular-nums">
              02. Bài viết chuyên sâu ({filteredArticles.length})
            </h2>
            {filteredArticles.length === 0 ? (
              <div className="py-8 border-y border-[#DDD7CA] text-sm text-[#57534A] space-y-2">
                <p>Chưa có bài viết đã xuất bản riêng cho nhóm bệnh đang chọn.</p>
                <button
                  type="button"
                  onClick={() => setSelectedCondition('')}
                  className="text-xs font-medium text-[#1B4D3E] hover:underline cursor-pointer"
                >
                  Xem toàn bộ bài viết chuyên sâu
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#DDD7CA] border-y border-[#DDD7CA]">
                {filteredArticles.map((art) => (
                  <article
                    key={art.id}
                    onClick={() => onNavigate(`/bai-viet/${art.slug}`)}
                    className="py-6 flex flex-col md:flex-row md:items-baseline justify-between gap-4 hover:bg-[#F2EFE7]/60 px-4 -mx-4 transition-colors cursor-pointer"
                  >
                    <div className="space-y-2 max-w-3xl">
                      <div className="text-xs text-[#57534A] flex flex-wrap items-center gap-2 tabular-nums">
                        <span>{art.source_ids.length} nguồn trích dẫn</span>
                        <span aria-hidden="true">·</span>
                        <span>Người rà soát: {art.reviewed_by}</span>
                        <span aria-hidden="true">·</span>
                        <span>{art.reviewed_at}</span>
                      </div>
                      <h3 className="font-serif text-2xl font-semibold text-[#1B1A17] hover:text-[#1B4D3E]">
                        {art.title}
                      </h3>
                      <p className="text-sm text-[#4A463E] leading-relaxed">{art.excerpt}</p>
                    </div>
                    <span className="text-sm font-medium text-[#1B4D3E] whitespace-nowrap shrink-0">
                      Đọc 3 lớp phân tích →
                    </span>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export function ArticleDetailPage({
  slug,
  onNavigate,
}: {
  slug: string;
  onNavigate: (path: string) => void;
}) {
  const [article, setArticle] = useState<Article | null>(null);
  const [sources, setSources] = useState<Source[]>([]);
  const [condition, setCondition] = useState<Condition | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    setArticle(null);
    api
      .getArticle(slug)
      .then((res) => {
        setArticle(res.article);
        setSources(res.sources);
        setCondition(res.condition);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Không tìm thấy bài viết.'));
  }, [slug]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-16 space-y-4">
        <h1 className="font-serif text-3xl font-semibold">Không tìm thấy bài viết</h1>
        <p className="text-[#57534A]">{error}</p>
        <button
          type="button"
          onClick={() => onNavigate('/phong-benh')}
          className="text-sm text-[#1B4D3E] hover:underline cursor-pointer"
        >
          ← Quay lại chuyên mục Phòng bệnh
        </button>
      </div>
    );
  }

  if (!article) {
    return <div className="max-w-4xl mx-auto px-6 py-16 text-sm text-[#57534A]">Đang tải bài viết…</div>;
  }

  const layers = [
    {
      id: 'lop-y-van-co',
      index: '01',
      kicker: 'Lớp 01 · Theo y văn cổ',
      title: 'Y văn cổ nói gì?',
      subtitle: 'Hệ quy chiếu Âm Dương, Ngũ Hành và nguyên tắc dưỡng sinh cổ điển',
      body: article.classic_section,
      borderClass: 'border-[#DDD7CA]',
      kickerClass: 'text-[#7C4D1E]',
    },
    {
      id: 'lop-thuc-hanh',
      index: '02',
      kicker: 'Lớp 02 · Theo thực hành thực dưỡng',
      title: 'Thực hành thực dưỡng ứng dụng ra sao?',
      subtitle: 'Điều chỉnh khẩu phần, cách nấu và gia vị phù hợp khí hậu Việt Nam',
      body: article.practice_section,
      borderClass: 'border-[#DDD7CA]',
      kickerClass: 'text-[#57534A]',
    },
    {
      id: 'lop-y-hoc-hien-dai',
      index: '03',
      kicker: 'Lớp 03 · Bằng chứng y học hiện đại',
      title: 'Y học hiện đại nói gì?',
      subtitle: 'Đối chiếu cơ chế dinh dưỡng lâm sàng và ranh giới bằng chứng khoa học',
      body: article.modern_section,
      borderClass: 'border-[#1B4D3E]/40',
      kickerClass: 'text-[#1B4D3E]',
    },
  ];

  return (
    <article className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      <button
        type="button"
        onClick={() => onNavigate('/phong-benh')}
        className="inline-flex items-center gap-2 text-sm text-[#57534A] hover:text-[#1B1A17] cursor-pointer whitespace-nowrap shrink-0"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Quay lại chuyên mục Phòng bệnh mạn tính</span>
      </button>

      <header className="space-y-4 border-b border-[#DDD7CA] pb-7 max-w-4xl">
        <div className="text-xs text-[#57534A] flex flex-wrap items-center gap-2 tabular-nums">
          <span className="font-medium text-[#1B4D3E]">Chuyên đề 3 lớp thông tin</span>
          {condition && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate(`/phong-benh#${condition.slug}`)}
                className="hover:text-[#1B4D3E] hover:underline cursor-pointer"
              >
                {condition.name}
              </button>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>Rà soát {article.reviewed_at}</span>
          <span aria-hidden="true">·</span>
          <span>{sources.length} nguồn tham chiếu</span>
        </div>

        <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#1B1A17] leading-tight text-balance">
          {article.title}
        </h1>

        <p className="text-lg text-[#4A463E] leading-relaxed max-w-prose">{article.excerpt}</p>

        {/* Standardized 3-Layer + Red Flags Quick Navigation */}
        <nav
          aria-label="Mục lục ba lớp kiến thức"
          className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#57534A]"
        >
          <span className="font-mono text-[#1B1A17]">CẤU TRÚC BÀI:</span>
          {layers.map((layer) => (
            <button
              key={layer.id}
              type="button"
              onClick={() => scrollToSection(layer.id)}
              className="hover:text-[#1B4D3E] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              {layer.index}. {layer.title}
            </button>
          ))}
          <button
            type="button"
            onClick={() => scrollToSection('dau-hieu-di-kham')}
            className="text-[#8C2D19] font-medium hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            Dấu hiệu cần đi khám
          </button>
        </nav>
      </header>

      <MedicalSafetyBanner />

      {/* Asymmetric Editorial Reading Canvas (70% prose / 30% margin citations) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-7">
          {layers.map((layer) => (
            <section
              key={layer.id}
              id={layer.id}
              className={`scroll-mt-24 bg-white border ${layer.borderClass} rounded-md p-7 space-y-4`}
            >
              <div className="space-y-1.5 border-b border-[#ECE8DF] pb-4">
                <div className={`text-xs font-medium ${layer.kickerClass}`}>{layer.kicker}</div>
                <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">{layer.title}</h2>
                <p className="text-xs text-[#57534A]">{layer.subtitle}</p>
              </div>
              <p className="text-base text-[#1B1A17] leading-[1.8] max-w-prose whitespace-pre-line">{layer.body}</p>
            </section>
          ))}

          {/* Mandatory Clinical Red Flags Box */}
          <section
            id="dau-hieu-di-kham"
            role="alert"
            className="scroll-mt-24 bg-[#FDF2F0] border border-[#E6B8AF] rounded-md p-6 space-y-3"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0 text-[#8C2D19]" aria-hidden="true" />
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#8C2D19]">Cảnh báo lâm sàng bắt buộc</div>
                <h2 className="font-serif text-xl font-semibold text-[#7F2315]">
                  Dấu hiệu cần đi khám bác sĩ ngay
                </h2>
                <p className="text-sm text-[#7F2315] leading-relaxed whitespace-pre-line">{article.red_flags}</p>
                <p className="text-xs text-[#8C2D19] pt-2 border-t border-[#E6B8AF]/70">
                  Nguyên tắc an toàn: Chế độ ăn thực dưỡng chỉ hỗ trợ phòng bệnh chủ động, không thay thế phác đồ điều
                  trị và không tự ý ngừng thuốc khi chưa có chỉ định của bác sĩ.
                </p>
              </div>
            </div>
          </section>

          {/* Soft Editorial CTA to /cong-cu and /cong-thuc */}
          <section
            aria-label="Gợi ý bước thực hành tiếp theo"
            className="bg-[#F2EFE7] border border-[#DDD7CA] rounded-md p-6 sm:p-7 space-y-5"
          >
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[#1B4D3E]">Thực hành chủ động từ căn bếp</div>
              <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">
                Áp dụng kiến thức vào bữa ăn hằng ngày một cách nhẹ nhàng
              </h2>
              <p className="text-sm text-[#4A463E] leading-relaxed max-w-2xl">
                Thay vì kiêng khem cực đoan, bạn có thể bắt đầu từ việc đối chiếu thiên hướng thể trạng tham khảo hoặc
                chọn sẵn vài công thức cân bằng theo mùa phù hợp với khẩu vị gia đình.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-[#DDD7CA] rounded-md p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-[#57534A]">
                    <Compass className="w-4 h-4 text-[#1B4D3E]" aria-hidden="true" />
                    <span>Công cụ tham khảo</span>
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-[#1B1A17]">
                    Trắc nghiệm thể trạng &amp; Thực đơn mùa
                  </h3>
                  <p className="text-xs text-[#4A463E] leading-relaxed">
                    Đối chiếu thiên hướng hàn — nhiệt trên trình duyệt và lọc món hợp mục tiêu phòng bệnh.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/cong-cu')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
                >
                  <span>Mở bộ công cụ</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="bg-white border border-[#DDD7CA] rounded-md p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-[#57534A]">
                    <UtensilsCrossed className="w-4 h-4 text-[#7C4D1E]" aria-hidden="true" />
                    <span>Thư viện bếp Việt</span>
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-[#1B1A17]">
                    Công thức thực dưỡng nhiệt đới
                  </h3>
                  <p className="text-xs text-[#4A463E] leading-relaxed">
                    Khám phá món cháo, canh thanh và trà ấm kèm tỷ lệ, mùa phù hợp và đối tượng cần tránh.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/cong-thuc')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-[#1B1A17] bg-[#F8F6F1] border border-[#CFC8B9] hover:border-[#1B4D3E] hover:text-[#1B4D3E] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
                >
                  <span>Xem công thức</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="bg-white border border-[#DDD7CA] rounded-md p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-[#57534A]">
                    <BookOpen className="w-4 h-4 text-[#1B4D3E]" aria-hidden="true" />
                    <span>Tài liệu sống miễn phí</span>
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-[#1B1A17]">
                    Tải Cẩm Nang PDF (A4) / Markdown
                  </h3>
                  <p className="text-xs text-[#4A463E] leading-relaxed">
                    Tự động tổng hợp bài viết, thực phẩm và công thức mới nhất theo từng nhóm phòng bệnh.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/tai-lieu-mien-phi')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-[#1B1A17] bg-[#F8F6F1] border border-[#CFC8B9] hover:border-[#1B4D3E] hover:text-[#1B4D3E] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
                >
                  <span>Mở thư viện cẩm nang</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Right Margin Sidebar: Reviewer, Related Condition & Verified Sources */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-[#F2EFE7] border border-[#DDD7CA] rounded-md p-5 space-y-3 text-xs">
            <div className="font-mono text-[#57534A]">THÔNG TIN RÀ SOÁT</div>
            <dl className="space-y-2.5">
              <div>
                <dt className="text-[#57534A]">Người rà soát</dt>
                <dd className="text-sm font-medium text-[#1B1A17]">{article.reviewed_by}</dd>
              </div>
              <div>
                <dt className="text-[#57534A]">Ngày rà soát gần nhất</dt>
                <dd className="font-mono tabular-nums text-[#1B1A17]">{article.reviewed_at}</dd>
              </div>
              <div>
                <dt className="text-[#57534A]">Kiểm tra bộ lọc YMYL</dt>
                <dd className="text-[#1B4D3E] font-medium">
                  {article.ymyl_check_passed ? 'Đạt chuẩn an toàn ngôn ngữ' : 'Đã duyệt ngoại lệ có nhật ký'}
                </dd>
              </div>
            </dl>
          </div>

          {condition && (
            <div className="bg-white border border-[#DDD7CA] rounded-md p-5 space-y-3 text-xs">
              <div className="font-mono text-[#57534A]">CHỦ ĐỀ PHÒNG BỆNH LIÊN QUAN</div>
              <div className="font-serif text-lg font-semibold text-[#1B1A17]">{condition.name}</div>
              <p className="text-[#4A463E] leading-relaxed">{condition.summary}</p>
              <button
                type="button"
                onClick={() => onNavigate(`/phong-benh#${condition.slug}`)}
                className="text-xs font-medium text-[#1B4D3E] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Xem tổng quan nhóm bệnh →
              </button>
            </div>
          )}

          <div className="bg-white border border-[#DDD7CA] rounded-md p-5 space-y-4">
            <div className="text-xs font-mono text-[#57534A] tabular-nums">NGUỒN TRÍCH DẪN ({sources.length})</div>
            <ol className="space-y-4 text-xs">
              {sources.map((src, i) => (
                <li key={src.id} className="space-y-1 border-b border-[#ECE8DF] pb-3 last:border-b-0 last:pb-0">
                  <div className="font-medium text-sm text-[#1B1A17]">
                    [{i + 1}] {src.title}
                  </div>
                  <div className="text-[#57534A]">
                    {src.author} ({src.year})
                  </div>
                  <div className="text-[#1B4D3E]">{formatLicenceStatus(src.licence_status)}</div>
                  {src.url && (
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1B4D3E] underline inline-block pt-0.5"
                    >
                      Mở tài liệu gốc ↗
                    </a>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </article>
  );
}
