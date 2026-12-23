import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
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
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1B1A17]">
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
              <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">01. Bốn nhóm bệnh mạn tính trọng tâm</h2>
              {selectedCondition && (
                <button
                  type="button"
                  onClick={() => setSelectedCondition('')}
                  className="text-xs font-medium text-[#1B4D3E] hover:underline cursor-pointer"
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
                    className={`bg-white border rounded-md p-6 space-y-4 transition-colors ${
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

                    <div className="p-3.5 bg-[#FDF2F0] border border-[#E6B8AF] rounded text-xs text-[#7F2315]">
                      <strong className="font-semibold">Dấu hiệu cần đi khám ngay: </strong>
                      {cond.red_flags}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Published Articles List */}
          <section className="space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">
              02. Bài viết chuyên sâu ({filteredArticles.length})
            </h2>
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
    api
      .getArticle(slug)
      .then((res) => {
        setArticle(res.article);
        setSources(res.sources);
        setCondition(res.condition);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Không tìm thấy bài viết.'));
  }, [slug]);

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

  return (
    <article className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      <button
        type="button"
        onClick={() => onNavigate('/phong-benh')}
        className="inline-flex items-center gap-2 text-sm text-[#57534A] hover:text-[#1B1A17] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Quay lại chuyên mục Phòng bệnh mạn tính</span>
      </button>

      <header className="space-y-4 border-b border-[#DDD7CA] pb-7 max-w-4xl">
        <div className="text-xs font-mono text-[#57534A] flex flex-wrap items-center gap-2 tabular-nums">
          <span>PHÂN TÍCH 3 LỚP THÔNG TIN</span>
          {condition && (
            <>
              <span aria-hidden="true">·</span>
              <span>{condition.name.toUpperCase()}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>RÀ SOÁT {article.reviewed_at}</span>
        </div>

        <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#1B1A17] leading-tight">
          {article.title}
        </h1>

        <p className="text-lg text-[#4A463E] leading-relaxed">{article.excerpt}</p>
      </header>

      <MedicalSafetyBanner />

      {/* Asymmetric Editorial Reading Canvas (70% prose / 30% margin citations) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-8">
          <section className="bg-white border border-[#DDD7CA] rounded-md p-7 space-y-3">
            <div className="text-xs font-mono text-[#7C4D1E]">LỚP 01 · THEO Y VĂN CỔ</div>
            <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">Y văn cổ nói gì?</h2>
            <p className="text-base text-[#1B1A17] leading-[1.8] max-w-prose">{article.classic_section}</p>
          </section>

          <section className="bg-white border border-[#DDD7CA] rounded-md p-7 space-y-3">
            <div className="text-xs font-mono text-[#57534A]">LỚP 02 · THEO THỰC HÀNH THỰC DƯỠNG</div>
            <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">Thực hành thực dưỡng ứng dụng ra sao?</h2>
            <p className="text-base text-[#1B1A17] leading-[1.8] max-w-prose">{article.practice_section}</p>
          </section>

          <section className="bg-white border border-[#1B4D3E]/35 rounded-md p-7 space-y-3">
            <div className="text-xs font-mono text-[#1B4D3E]">LỚP 03 · BẰNG CHỨNG Y HỌC HIỆN ĐẠI</div>
            <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">Y học hiện đại nói gì?</h2>
            <p className="text-base text-[#1B1A17] leading-[1.8] max-w-prose">{article.modern_section}</p>
          </section>

          <section className="bg-[#FDF2F0] border border-[#E6B8AF] rounded-md p-6 space-y-2">
            <div className="text-xs font-mono text-[#8C2D19]">CẢNH BÁO LÂM SÀNG BẮT BUỘC</div>
            <h2 className="font-serif text-xl font-semibold text-[#7F2315]">Dấu hiệu cần đi khám bác sĩ ngay</h2>
            <p className="text-sm text-[#7F2315] leading-relaxed">{article.red_flags}</p>
          </section>
        </div>

        {/* Right Margin Sidebar: Reviewer & Verified Sources */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-[#F2EFE7] border border-[#DDD7CA] rounded-md p-5 space-y-3 text-xs">
            <div className="font-mono text-[#57534A]">THÔNG TIN RÀ SOÁT</div>
            <dl className="space-y-2">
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

          <div className="bg-white border border-[#DDD7CA] rounded-md p-5 space-y-4">
            <div className="text-xs font-mono text-[#57534A]">NGUỒN TRÍCH DẪN ({sources.length})</div>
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
