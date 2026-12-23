import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  FiveElementMonographSvg,
  MedicalSafetyBanner,
  YinYangScale,
} from '../components/EditorialParts';
import { PWAInstallButton } from '../components/PwaControls';
import { api, type OverviewData } from '../lib/api';

export function HomePage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getOverview()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Không tải được dữ liệu.'));
  }, []);

  const leadArticle = data?.featuredArticles[0];
  const secondaryArticles = data?.featuredArticles.slice(1, 4) ?? [];

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-16">
      {/* Institutional Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between py-2 space-y-6">
          <div className="space-y-5">
            <div className="text-xs font-mono tracking-wider text-[#57534A]">
              CHUYÊN TRANG THỰC DƯỠNG PHÒNG BỆNH · BEPTHUCDUONG.ORG
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl font-semibold leading-[1.15] text-[#1B1A17]">
              Thức ăn là nền tảng phòng bệnh từ xa, có nguồn gốc và đối chiếu khoa học
            </h1>

            <p className="text-base sm:text-lg text-[#4A463E] leading-relaxed max-w-2xl">
              Giải thích thực phẩm, dược thảo và công thức nấu ăn theo Âm Dương, Ngũ Hành từ y văn cổ (Hoàng Đế Nội
              Kinh, Tuệ Tĩnh, Hải Thượng Lãng Ông) — đồng thời tách bạch rõ với thực hành thực dưỡng và bằng chứng y
              học hiện đại.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/thu-vien')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Tra cứu thư viện thực phẩm</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/cong-cu')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#1B1A17] bg-white border border-[#CFC8B9] hover:border-[#1B4D3E] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Gợi ý thực đơn theo mùa</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <FiveElementMonographSvg />
        </div>
      </section>

      {/* Operational Utility Ribbon (Museum Pattern A) */}
      <section className="border-y border-[#DDD7CA] py-4 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-[#57534A]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 tabular-nums">
          <span>
            <strong className="font-semibold text-[#1B1A17]">{data?.counts.foods ?? '—'}</strong> thực phẩm
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-semibold text-[#1B1A17]">{data?.counts.herbs ?? '—'}</strong> dược thảo có phân tầng rủi ro
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-semibold text-[#1B1A17]">{data?.counts.recipes ?? '—'}</strong> công thức cân bằng
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-semibold text-[#1B1A17]">{data?.counts.sources ?? '—'}</strong> nguồn y văn & khoa học
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={() => onNavigate('/quy-trinh-bien-tap')}
            className="text-[#1B4D3E] font-medium hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Xem 4 nguyên tắc an toàn
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/admin')}
            className="text-[#57534A] hover:text-[#1B1A17] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Khu quản trị
          </button>
        </div>
      </section>

      <MedicalSafetyBanner />

      {error && (
        <div className="p-4 border border-[#D9A79C] bg-[#FDF2F0] text-[#8C2D19] rounded-md text-sm">
          {error}
        </div>
      )}

      {/* Three-Tier Editorial Front-Page Section: Chronic Disease Prevention */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DDD7CA] pb-4">
          <div>
            <div className="text-xs font-mono text-[#57534A]">01. CHUYÊN ĐỀ PHÒNG BỆNH MẠN TÍNH</div>
            <h2 className="font-serif text-3xl font-semibold text-[#1B1A17] mt-1">
              Tách bạch ba lớp thông tin trong từng bài viết
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/phong-benh')}
            className="text-sm font-medium text-[#1B4D3E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Xem tất cả bài viết →
          </button>
        </div>

        {leadArticle ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Tier 1: Lead Story */}
            <article className="lg:col-span-7 bg-white border border-[#DDD7CA] rounded-md p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="text-xs text-[#57534A] flex flex-wrap items-center gap-2">
                  <span className="font-medium text-[#1B4D3E]">Bài tiêu điểm</span>
                  <span aria-hidden="true">·</span>
                  <span>3 lớp: Cổ văn / Thực dưỡng / Y học hiện đại</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Rà soát {leadArticle.reviewed_at}</span>
                </div>

                <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B1A17] leading-snug">
                  <a
                    href={`/bai-viet/${leadArticle.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/bai-viet/${leadArticle.slug}`);
                    }}
                    className="hover:text-[#1B4D3E] transition-colors"
                  >
                    {leadArticle.title}
                  </a>
                </h3>

                <p className="text-[#4A463E] leading-relaxed">{leadArticle.excerpt}</p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-[#ECE8DF] text-xs text-[#57534A]">
                  <div>
                    <div className="font-medium text-[#1B1A17] mb-1">Theo y văn cổ</div>
                    <p className="line-clamp-3 leading-relaxed">{leadArticle.classic_section}</p>
                  </div>
                  <div>
                    <div className="font-medium text-[#1B1A17] mb-1">Thực hành thực dưỡng</div>
                    <p className="line-clamp-3 leading-relaxed">{leadArticle.practice_section}</p>
                  </div>
                  <div>
                    <div className="font-medium text-[#1B1A17] mb-1">Y học hiện đại</div>
                    <p className="line-clamp-3 leading-relaxed">{leadArticle.modern_section}</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#ECE8DF] text-xs text-[#57534A]">
                <span>Người rà soát: {leadArticle.reviewed_by}</span>
                <button
                  type="button"
                  onClick={() => onNavigate(`/bai-viet/${leadArticle.slug}`)}
                  className="text-sm font-medium text-[#1B4D3E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Đọc phân tích đầy đủ →
                </button>
              </div>
            </article>

            {/* Tier 2: Secondary Features */}
            <div className="lg:col-span-5 divide-y divide-[#DDD7CA] border-y border-[#DDD7CA]">
              {secondaryArticles.map((art) => (
                <article key={art.id} className="py-5 first:pt-2 last:pb-2 space-y-2">
                  <div className="text-xs text-[#57534A] flex items-center gap-2 tabular-nums">
                    <span>{art.source_ids.length} nguồn tham chiếu</span>
                    <span aria-hidden="true">·</span>
                    <span>Cập nhật {art.reviewed_at}</span>
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-[#1B1A17] leading-snug">
                    <a
                      href={`/bai-viet/${art.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/bai-viet/${art.slug}`);
                      }}
                      className="hover:text-[#1B4D3E] transition-colors"
                    >
                      {art.title}
                    </a>
                  </h3>
                  <p className="text-sm text-[#4A463E] line-clamp-2 leading-relaxed">{art.excerpt}</p>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-sm text-[#57534A] py-8">Đang tải chuyên mục bài viết…</div>
        )}
      </section>

      {/* Featured Balanced Recipes */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DDD7CA] pb-4">
          <div>
            <div className="text-xs font-mono text-[#57534A]">02. BẾP THỰC DƯỠNG CÂN BẰNG</div>
            <h2 className="font-serif text-3xl font-semibold text-[#1B1A17] mt-1">
              Công thức theo mùa, kèm lưu ý đối tượng cần tránh
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/cong-thuc')}
            className="text-sm font-medium text-[#1B4D3E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Xem kho công thức →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(data?.featuredRecipes ?? []).map((rec) => (
            <article
              key={rec.id}
              className="bg-white border border-[#DDD7CA] rounded-md p-6 flex flex-col justify-between space-y-4 hover:border-[#1B4D3E]/50 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="text-xs text-[#57534A] flex flex-wrap items-center gap-2 tabular-nums">
                  <span>Mùa {rec.season}</span>
                  <span aria-hidden="true">·</span>
                  <span>{rec.prep_time_minutes} phút</span>
                  <span aria-hidden="true">·</span>
                  <span>{rec.servings} khẩu phần</span>
                </div>
                <h3 className="font-serif text-xl font-semibold text-[#1B1A17]">
                  <a
                    href={`/cong-thuc/${rec.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/cong-thuc/${rec.slug}`);
                    }}
                    className="hover:text-[#1B4D3E]"
                  >
                    {rec.name}
                  </a>
                </h3>
                <p className="text-sm text-[#4A463E] leading-relaxed">{rec.yin_yang_note}</p>
              </div>

              <div className="pt-3 border-t border-[#ECE8DF] flex items-center justify-between gap-4 text-xs">
                <span className="text-[#57534A] truncate">Mục tiêu: {rec.health_goal}</span>
                <button
                  type="button"
                  onClick={() => onNavigate(`/cong-thuc/${rec.slug}`)}
                  className="text-[#1B4D3E] font-medium hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Chi tiết & in A4 →
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Featured Foods Catalog Preview */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DDD7CA] pb-4">
          <div>
            <div className="text-xs font-mono text-[#57534A]">03. THƯ VIỆN NGUYÊN LIỆU NỀN TẢNG</div>
            <h2 className="font-serif text-3xl font-semibold text-[#1B1A17] mt-1">
              Phân loại thực phẩm theo Âm Dương, Ngũ Hành và Tính vị
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/thu-vien')}
            className="text-sm font-medium text-[#1B4D3E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Mở toàn bộ thư viện →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(data?.featuredFoods ?? []).map((food) => (
            <article
              key={food.id}
              onClick={() => onNavigate(`/thuc-pham/${food.slug}`)}
              className="bg-white border border-[#DDD7CA] rounded-md p-5 space-y-4 hover:border-[#1B4D3E]/50 transition-colors cursor-pointer"
            >
              <div>
                <div className="text-xs text-[#57534A] flex items-center gap-2">
                  <span>{food.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>Hành {food.five_element}</span>
                  <span aria-hidden="true">·</span>
                  <span>Tính {food.nature}</span>
                </div>
                <h3 className="font-serif text-xl font-semibold text-[#1B1A17] mt-1">{food.name}</h3>
                <div className="text-xs italic text-[#6E695E]">{food.scientific_name}</div>
              </div>

              <YinYangScale score={food.yin_yang_score} />

              <p className="text-xs text-[#4A463E] line-clamp-2 leading-relaxed">{food.modern_evidence_note}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
