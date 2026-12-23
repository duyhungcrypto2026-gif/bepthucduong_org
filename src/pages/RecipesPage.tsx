import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Printer, Share2 } from 'lucide-react';
import type { Recipe, Source } from '../../core/domain/types';
import { MedicalSafetyBanner, formatLicenceStatus } from '../components/EditorialParts';
import { api } from '../lib/api';

const SEASONS = ['', 'Xuân', 'Hạ', 'Thu', 'Đông'];
const ORGANS = ['', 'Tỳ', 'Vị', 'Phế', 'Thận', 'Can', 'Tâm'];
const AVOID_PROFILES = [
  { value: '', label: 'Không loại trừ' },
  { value: 'tuyến giáp', label: 'Ẩn món lưu ý bệnh tuyến giáp' },
  { value: 'mang thai', label: 'Ẩn món lưu ý phụ nữ mang thai' },
  { value: 'warfarin', label: 'Ẩn món lưu ý thuốc chống đông' },
  { value: 'suy thận', label: 'Ẩn món lưu ý suy thận' },
];

export function RecipesPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [season, setSeason] = useState('');
  const [organ, setOrgan] = useState('');
  const [avoid, setAvoid] = useState('');
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .listRecipes({
        season: season || undefined,
        organ: organ || undefined,
        avoid: avoid || undefined,
      })
      .then((res) => setRecipes(res.items))
      .finally(() => setLoading(false));
  }, [season, organ, avoid]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      <div className="space-y-3 border-b border-[#DDD7CA] pb-6">
        <div className="text-xs font-mono text-[#57534A]">BẾP THỰC DƯỠNG CÂN BẰNG</div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1B1A17]">
          Công thức nấu ăn phòng bệnh
        </h1>
        <p className="text-[#4A463E] max-w-3xl leading-relaxed">
          Mọi công thức đều giải thích lý do cân bằng theo Âm Dương, Ngũ Hành, phương pháp chế biến, đối chiếu dinh
          dưỡng hiện đại và ghi rõ đối tượng cần thận trọng hoặc tránh dùng.
        </p>
      </div>

      <MedicalSafetyBanner compact />

      <div className="bg-[#F2EFE7] border border-[#DDD7CA] rounded-md p-4 flex flex-wrap items-center gap-4 text-xs">
        <label className="flex items-center gap-2 text-[#57534A]">
          <span>Mùa vụ:</span>
          <select
            value={season}
            onChange={(e) => setSeason(e.target.value)}
            className="bg-white border border-[#CFC8B9] rounded px-2.5 py-1.5 text-[#1B1A17]"
          >
            {SEASONS.map((s) => (
              <option key={s || 'all'} value={s}>
                {s ? `Mùa ${s}` : 'Tất cả các mùa'}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 text-[#57534A]">
          <span>Tạng phủ:</span>
          <select
            value={organ}
            onChange={(e) => setOrgan(e.target.value)}
            className="bg-white border border-[#CFC8B9] rounded px-2.5 py-1.5 text-[#1B1A17]"
          >
            {ORGANS.map((o) => (
              <option key={o || 'all'} value={o}>
                {o || 'Tất cả tạng phủ'}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 text-[#57534A]">
          <span>An toàn cá nhân:</span>
          <select
            value={avoid}
            onChange={(e) => setAvoid(e.target.value)}
            className="bg-white border border-[#CFC8B9] rounded px-2.5 py-1.5 text-[#1B1A17]"
          >
            {AVOID_PROFILES.map((p) => (
              <option key={p.value || 'none'} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <div className="py-12 text-sm text-[#57534A]">Đang tải danh sách công thức…</div>
      ) : recipes.length === 0 ? (
        <div className="py-12 text-sm text-[#57534A]">
          Không có công thức phù hợp bộ lọc hiện tại. Hãy nới rộng tiêu chí mùa vụ hoặc tạng phủ.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {recipes.map((rec) => (
            <article
              key={rec.id}
              onClick={() => onNavigate(`/cong-thuc/${rec.slug}`)}
              className="bg-white border border-[#DDD7CA] rounded-md p-6 flex flex-col justify-between space-y-5 hover:border-[#1B4D3E]/60 transition-colors cursor-pointer"
            >
              <div className="space-y-3">
                <div className="text-xs text-[#57534A] flex flex-wrap items-center gap-2 tabular-nums">
                  <span>Mùa {rec.season}</span>
                  <span aria-hidden="true">·</span>
                  <span>{rec.prep_time_minutes} phút</span>
                  <span aria-hidden="true">·</span>
                  <span>{rec.servings} khẩu phần</span>
                  <span aria-hidden="true">·</span>
                  <span>{rec.cooking_method}</span>
                </div>

                <h2 className="font-serif text-2xl font-semibold text-[#1B1A17] leading-snug">{rec.name}</h2>

                <div className="text-xs text-[#1B4D3E] font-medium">
                  Mục tiêu: {rec.health_goal} · Tạng phủ: {rec.target_organs}
                </div>

                <p className="text-sm text-[#4A463E] leading-relaxed">{rec.yin_yang_note}</p>
              </div>

              <div className="pt-3 border-t border-[#ECE8DF] text-xs text-[#6B3F0E]">
                <strong className="font-semibold">Đối tượng cần thận trọng: </strong>
                <span className="line-clamp-2">{rec.who_should_avoid}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function RecipeDetailPage({
  slug,
  onNavigate,
}: {
  slug: string;
  onNavigate: (path: string) => void;
}) {
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setError(null);
    api
      .getRecipe(slug)
      .then((res) => {
        setRecipe(res.recipe);
        setSource(res.source);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Không tìm thấy công thức.'));
  }, [slug]);

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-16 space-y-4">
        <h1 className="font-serif text-3xl font-semibold">Không tìm thấy công thức</h1>
        <p className="text-[#57534A]">{error}</p>
        <button
          type="button"
          onClick={() => onNavigate('/cong-thuc')}
          className="text-sm font-medium text-[#1B4D3E] hover:underline cursor-pointer"
        >
          ← Quay lại danh sách công thức
        </button>
      </div>
    );
  }

  if (!recipe) {
    return <div className="max-w-4xl mx-auto px-6 py-16 text-sm text-[#57534A]">Đang tải công thức…</div>;
  }

  return (
    <article className="max-w-5xl mx-auto px-6 py-10 space-y-8">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('/cong-thuc')}
          className="inline-flex items-center gap-2 text-sm text-[#57534A] hover:text-[#1B1A17] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại kho công thức</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleCopyShare}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#1B1A17] bg-white border border-[#CFC8B9] hover:border-[#1B4D3E] rounded-md cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#1B4D3E]" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copied ? 'Đã sao chép liên kết' : 'Chia sẻ liên kết'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-md cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>In công thức (khổ A4)</span>
          </button>
        </div>
      </div>

      <header className="space-y-3 border-b border-[#DDD7CA] pb-6">
        <div className="text-xs font-mono text-[#57534A] flex flex-wrap items-center gap-2 tabular-nums">
          <span>CÔNG THỨC THỰC DƯỠNG</span>
          <span aria-hidden="true">·</span>
          <span>MÙA {recipe.season.toUpperCase()}</span>
          <span aria-hidden="true">·</span>
          <span>{recipe.prep_time_minutes} PHÚT</span>
          <span aria-hidden="true">·</span>
          <span>{recipe.servings} KHẨU PHẦN</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1B1A17]">{recipe.name}</h1>
        <div className="text-sm text-[#57534A]">
          Phương pháp: <strong className="font-medium text-[#1B1A17]">{recipe.cooking_method}</strong> · Mục tiêu:{' '}
          {recipe.health_goal} · Tạng phủ: {recipe.target_organs}
        </div>
      </header>

      <MedicalSafetyBanner />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Ingredients */}
        <section className="lg:col-span-5 bg-white border border-[#DDD7CA] rounded-md p-6 space-y-4 self-start print-break-avoid">
          <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">Nguyên liệu ({recipe.servings} khẩu phần)</h2>
          <ul className="divide-y divide-[#ECE8DF] text-sm">
            {recipe.ingredients.map((ing, i) => (
              <li key={i} className="py-3 space-y-1">
                <div className="flex items-baseline justify-between gap-4">
                  {ing.food_slug ? (
                    <button
                      type="button"
                      onClick={() => onNavigate(`/thuc-pham/${ing.food_slug}`)}
                      className="font-medium text-[#1B4D3E] hover:underline text-left cursor-pointer"
                    >
                      {ing.name}
                    </button>
                  ) : (
                    <span className="font-medium text-[#1B1A17]">{ing.name}</span>
                  )}
                  <span className="font-mono text-xs tabular-nums text-[#57534A] shrink-0">{ing.amount}</span>
                </div>
                <div className="text-xs text-[#6E695E]">{ing.role}</div>
              </li>
            ))}
          </ul>
        </section>

        {/* Steps & Balance Explanations */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-[#DDD7CA] rounded-md p-6 space-y-4 print-break-avoid">
            <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">Cách chế biến</h2>
            <ol className="space-y-4 text-sm text-[#1B1A17] leading-relaxed">
              {recipe.steps.map((step, i) => (
                <li key={i} className="flex gap-4">
                  <span className="font-mono text-xs text-[#1B4D3E] font-semibold tabular-nums pt-0.5 shrink-0">
                    {String(i + 1).padStart(2, '0')}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="bg-white border border-[#DDD7CA] rounded-md p-6 space-y-4 print-break-avoid">
            <div className="text-xs font-mono text-[#7C4D1E]">VÌ SAO MÓN NÀY CÂN BẰNG (ÂM DƯƠNG &amp; NGŨ HÀNH)</div>
            <p className="text-sm text-[#1B1A17] leading-relaxed">{recipe.yin_yang_note}</p>
            <p className="text-sm text-[#4A463E] leading-relaxed border-t border-[#ECE8DF] pt-3">
              <strong className="font-medium text-[#1B1A17]">Phối hợp Ngũ Hành: </strong>
              {recipe.five_element_balance}
            </p>
          </section>

          <section className="bg-white border border-[#DDD7CA] rounded-md p-6 space-y-3 print-break-avoid">
            <div className="text-xs font-mono text-[#1B4D3E]">BẰNG CHỨNG Y HỌC HIỆN ĐẠI</div>
            <p className="text-sm text-[#1B1A17] leading-relaxed">{recipe.modern_evidence_note}</p>
          </section>

          <section className="bg-[#FDF7EC] border border-[#DFC48C] rounded-md p-6 space-y-2 print-break-avoid">
            <div className="text-xs font-mono text-[#8A4F12]">ĐỐI TƯỢNG CẦN TRÁNH HOẶC THẬN TRỌNG</div>
            <p className="text-sm text-[#563109] leading-relaxed">{recipe.who_should_avoid}</p>
          </section>

          <footer className="bg-[#F2EFE7] border border-[#DDD7CA] rounded-md p-5 text-xs text-[#4A463E] space-y-1 print-break-avoid">
            <div>
              <strong className="text-[#1B1A17]">Người rà soát:</strong> {recipe.reviewed_by} · Ngày {recipe.reviewed_at}
            </div>
            {source && (
              <div>
                <strong className="text-[#1B1A17]">Nguồn tham chiếu:</strong> {source.title} ({source.author},{' '}
                {source.year}) — {formatLicenceStatus(source.licence_status)}
              </div>
            )}
          </footer>
        </div>
      </div>
    </article>
  );
}
