import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { Food, Herb, Recipe, Source } from '../../core/domain/types';
import {
  MedicalSafetyBanner,
  YinYangScale,
  formatLicenceStatus,
  formatRiskLevel,
} from '../components/EditorialParts';
import { api } from '../lib/api';

const ELEMENTS = ['tất cả', 'mộc', 'hỏa', 'thổ', 'kim', 'thủy'];
const NATURES = ['tất cả', 'hàn', 'lương', 'bình', 'ôn', 'nhiệt'];

export function LibraryPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [tab, setTab] = useState<'foods' | 'herbs'>('foods');
  const [element, setElement] = useState('tất cả');
  const [nature, setNature] = useState('tất cả');
  const [riskFilter, setRiskFilter] = useState('all');
  const [foods, setFoods] = useState<Food[]>([]);
  const [herbs, setHerbs] = useState<Herb[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    if (tab === 'foods') {
      api
        .listFoods({
          element: element === 'tất cả' ? undefined : element,
          nature: nature === 'tất cả' ? undefined : nature,
        })
        .then((res) => setFoods(res.items))
        .finally(() => setLoading(false));
    } else {
      api
        .listHerbs({
          element: element === 'tất cả' ? undefined : element,
          riskLevel: riskFilter === 'all' ? undefined : riskFilter,
        })
        .then((res) => setHerbs(res.items))
        .finally(() => setLoading(false));
    }
  }, [tab, element, nature, riskFilter]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      <div className="space-y-3 border-b border-[#DDD7CA] pb-6">
        <div className="text-xs font-mono text-[#57534A]">THƯ VIỆN TRA CỨU PHÂN LOẠI</div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1B1A17]">
          Thư viện Thực phẩm &amp; Dược thảo
        </h1>
        <p className="text-[#4A463E] max-w-3xl leading-relaxed">
          Mỗi mục đều trình bày thang Âm Dương (−5 đến +5), Ngũ Hành, tính vị, tạng phủ quy kinh, lưu ý thận trọng và
          đối chiếu dinh dưỡng hiện đại. Mục Dược thảo bắt buộc ghi rõ mức độ rủi ro, chống chỉ định và tương tác thuốc.
        </p>
      </div>

      <MedicalSafetyBanner compact />

      {/* Interactive Segmented Control + Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#F2EFE7] border border-[#DDD7CA] rounded-md p-4">
        <div className="inline-flex items-center p-1 bg-[#E5E0D5] rounded-md self-start">
          <button
            type="button"
            onClick={() => setTab('foods')}
            className={`px-4 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'foods' ? 'bg-white text-[#1B1A17] shadow-xs' : 'text-[#57534A] hover:text-[#1B1A17]'
            }`}
          >
            Thực phẩm hằng ngày
          </button>
          <button
            type="button"
            onClick={() => setTab('herbs')}
            className={`px-4 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'herbs' ? 'bg-white text-[#1B1A17] shadow-xs' : 'text-[#57534A] hover:text-[#1B1A17]'
            }`}
          >
            Dược thảo (có phân tầng rủi ro)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2 text-[#57534A]">
            <span>Ngũ hành:</span>
            <select
              value={element}
              onChange={(e) => setElement(e.target.value)}
              className="bg-white border border-[#CFC8B9] rounded px-2.5 py-1.5 text-[#1B1A17]"
            >
              {ELEMENTS.map((el) => (
                <option key={el} value={el}>
                  {el === 'tất cả' ? 'Tất cả' : el.charAt(0).toUpperCase() + el.slice(1)}
                </option>
              ))}
            </select>
          </label>

          {tab === 'foods' ? (
            <label className="flex items-center gap-2 text-[#57534A]">
              <span>Tính khí:</span>
              <select
                value={nature}
                onChange={(e) => setNature(e.target.value)}
                className="bg-white border border-[#CFC8B9] rounded px-2.5 py-1.5 text-[#1B1A17]"
              >
                {NATURES.map((n) => (
                  <option key={n} value={n}>
                    {n === 'tất cả' ? 'Tất cả' : n.charAt(0).toUpperCase() + n.slice(1)}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="flex items-center gap-2 text-[#57534A]">
              <span>Mức rủi ro:</span>
              <select
                value={riskFilter}
                onChange={(e) => setRiskFilter(e.target.value)}
                className="bg-white border border-[#CFC8B9] rounded px-2.5 py-1.5 text-[#1B1A17]"
              >
                <option value="all">Tất cả mức</option>
                <option value="low">Thấp</option>
                <option value="moderate">Trung bình</option>
                <option value="high">Cao (cần kiểm soát)</option>
              </select>
            </label>
          )}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-sm text-[#57534A]">Đang tải danh mục…</div>
      ) : tab === 'foods' ? (
        foods.length === 0 ? (
          <div className="py-12 text-sm text-[#57534A]">Không có thực phẩm phù hợp bộ lọc hiện tại.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {foods.map((food) => (
              <article
                key={food.id}
                onClick={() => onNavigate(`/thuc-pham/${food.slug}`)}
                className="bg-white border border-[#DDD7CA] rounded-md p-6 flex flex-col justify-between space-y-4 hover:border-[#1B4D3E]/60 transition-colors cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="text-xs text-[#57534A] flex flex-wrap items-center gap-2">
                    <span>{food.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>Hành {food.five_element}</span>
                    <span aria-hidden="true">·</span>
                    <span>Tính {food.nature}</span>
                    <span aria-hidden="true">·</span>
                    <span>Mùa {food.season}</span>
                  </div>
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-[#1B1A17]">{food.name}</h2>
                    <div className="text-xs italic text-[#6E695E]">{food.scientific_name}</div>
                  </div>
                  <YinYangScale score={food.yin_yang_score} />
                  <p className="text-xs text-[#4A463E] leading-relaxed">
                    <strong className="font-medium text-[#1B1A17]">Vị &amp; Tạng phủ:</strong> {food.flavors} · Quy{' '}
                    {food.organs}.
                  </p>
                </div>

                <div className="pt-3 border-t border-[#ECE8DF] text-xs text-[#6B3F0E]">
                  <strong className="font-medium">Lưu ý:</strong>{' '}
                  <span className="line-clamp-2">{food.cautions}</span>
                </div>
              </article>
            ))}
          </div>
        )
      ) : herbs.length === 0 ? (
        <div className="py-12 text-sm text-[#57534A]">Không có dược thảo phù hợp bộ lọc hiện tại.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {herbs.map((herb) => {
            const risk = formatRiskLevel(herb.risk_level);
            return (
              <article
                key={herb.id}
                onClick={() => onNavigate(`/duoc-thao/${herb.slug}`)}
                className="bg-white border border-[#DDD7CA] rounded-md p-6 space-y-4 hover:border-[#1B4D3E]/60 transition-colors cursor-pointer"
              >
                <div className="space-y-1.5">
                  <div className={`text-xs ${risk.toneClass}`}>{risk.text}</div>
                  <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">{herb.name}</h2>
                  <div className="text-xs text-[#57534A]">
                    <em>{herb.scientific_name}</em> · Hành {herb.five_element} · Tính {herb.nature} · Quy {herb.organs}
                  </div>
                </div>

                <YinYangScale score={herb.yin_yang_score} />

                <div className="text-xs space-y-2 pt-3 border-t border-[#ECE8DF] text-[#4A463E]">
                  <p>
                    <strong className="text-[#8C2D19]">Chống chỉ định:</strong> {herb.contraindications}
                  </p>
                  <p>
                    <strong className="text-[#1B1A17]">Tương tác thuốc:</strong> {herb.drug_interactions}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function FoodDetailPage({
  slug,
  kind,
  onNavigate,
}: {
  slug: string;
  kind: 'food' | 'herb';
  onNavigate: (path: string) => void;
}) {
  const [item, setItem] = useState<Food | Herb | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [relatedRecipes, setRelatedRecipes] = useState<Recipe[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    if (kind === 'food') {
      api
        .getFood(slug)
        .then((res) => {
          setItem(res.food);
          setSource(res.source);
          setRelatedRecipes(res.relatedRecipes);
        })
        .catch((err) => setError(err instanceof Error ? err.message : 'Không tìm thấy mục này.'));
    } else {
      api
        .getHerb(slug)
        .then((res) => {
          setItem(res.herb);
          setSource(res.source);
          setRelatedRecipes([]);
        })
        .catch((err) => setError(err instanceof Error ? err.message : 'Không tìm thấy dược thảo này.'));
    }
  }, [slug, kind]);

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-16 space-y-4">
        <h1 className="font-serif text-3xl font-semibold">Không tìm thấy hồ sơ</h1>
        <p className="text-[#57534A]">{error}</p>
        <button
          type="button"
          onClick={() => onNavigate('/thu-vien')}
          className="text-sm font-medium text-[#1B4D3E] hover:underline cursor-pointer"
        >
          ← Quay lại Thư viện
        </button>
      </div>
    );
  }

  if (!item) {
    return <div className="max-w-4xl mx-auto px-6 py-16 text-sm text-[#57534A]">Đang tải hồ sơ…</div>;
  }

  const herb = kind === 'herb' ? (item as Herb) : null;

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
      <button
        type="button"
        onClick={() => onNavigate('/thu-vien')}
        className="inline-flex items-center gap-2 text-sm text-[#57534A] hover:text-[#1B1A17] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Quay lại Thư viện Thực phẩm &amp; Dược thảo</span>
      </button>

      {/* Museum Accession Sheet Header */}
      <header className="space-y-3 border-b border-[#DDD7CA] pb-6">
        <div className="text-xs font-mono text-[#57534A] flex flex-wrap items-center gap-2">
          <span>{kind === 'herb' ? 'HỒ SƠ DƯỢC THẢO' : 'HỒ SƠ THỰC PHẨM'}</span>
          <span aria-hidden="true">·</span>
          <span>MÃ {item.id.toUpperCase()}</span>
          <span aria-hidden="true">·</span>
          <span>RÀ SOÁT {item.reviewed_at}</span>
        </div>
        <h1 className="font-serif text-4xl font-semibold text-[#1B1A17]">{item.name}</h1>
        <div className="text-base italic text-[#57534A]">{item.scientific_name}</div>
        {herb && <div className={`text-sm pt-1 ${formatRiskLevel(herb.risk_level).toneClass}`}>{formatRiskLevel(herb.risk_level).text}</div>}
      </header>

      <MedicalSafetyBanner />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Structured Accession Definition Grid */}
        <div className="lg:col-span-5 bg-white border border-[#DDD7CA] rounded-md p-6 space-y-5 self-start">
          <h2 className="font-serif text-xl font-semibold text-[#1B1A17]">Thuộc tính Âm Dương &amp; Ngũ Hành</h2>
          <YinYangScale score={item.yin_yang_score} />

          <dl className="divide-y divide-[#ECE8DF] text-sm">
            {[
              ['Phân nhóm', item.category],
              ['Tính khí (Tứ khí)', item.nature],
              ['Ngũ vị', item.flavors],
              ['Ngũ hành', item.five_element],
              ['Tạng phủ quy kinh', item.organs],
              ['Mùa vụ phù hợp', item.season],
              ['Người rà soát', item.reviewed_by],
            ].map(([label, val]) => (
              <div key={label} className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#57534A]">{label}</dt>
                <dd className="text-[#1B1A17] font-medium text-right">{val}</dd>
              </div>
            ))}
          </dl>

          {item.nutrition.key_nutrients?.length > 0 && (
            <div className="pt-3 border-t border-[#ECE8DF] space-y-2">
              <div className="text-xs font-mono text-[#57534A]">THÀNH PHẦN DINH DƯỠNG CHÍNH (100G)</div>
              <div className="text-xs text-[#4A463E] tabular-nums space-y-1">
                {item.nutrition.calories_kcal !== undefined && (
                  <div>Năng lượng: {item.nutrition.calories_kcal} kcal · Xơ: {item.nutrition.fiber_g ?? '—'} g · Đạm: {item.nutrition.protein_g ?? '—'} g</div>
                )}
                <div>Vi chất tiêu biểu: {item.nutrition.key_nutrients.join(', ')}.</div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Three-Layer Evidence & Safety Details */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-[#DDD7CA] rounded-md p-6 space-y-3">
            <div className="text-xs font-mono text-[#1B4D3E]">BẰNG CHỨNG Y HỌC HIỆN ĐẠI</div>
            <p className="text-[#1B1A17] leading-relaxed">{item.modern_evidence_note}</p>
          </section>

          <section className="bg-[#FDF7EC] border border-[#DFC48C] rounded-md p-6 space-y-3">
            <div className="text-xs font-mono text-[#8A4F12]">CẢNH BÁO &amp; THẬN TRỌNG KHI SỬ DỤNG</div>
            <p className="text-sm text-[#563109] leading-relaxed">{item.cautions}</p>

            {herb && (
              <div className="pt-3 border-t border-[#DFC48C] space-y-2.5 text-sm text-[#563109]">
                <p>
                  <strong className="font-semibold text-[#8C2D19]">Chống chỉ định bắt buộc: </strong>
                  {herb.contraindications}
                </p>
                <p>
                  <strong className="font-semibold">Tương tác thuốc cần lưu ý: </strong>
                  {herb.drug_interactions}
                </p>
                <p>
                  <strong className="font-semibold">Ghi chú liều tham khảo tối đa: </strong>
                  {herb.max_dose_note}
                </p>
              </div>
            )}
          </section>

          {source && (
            <section className="bg-[#F2EFE7] border border-[#DDD7CA] rounded-md p-5 text-xs text-[#4A463E] space-y-1">
              <div className="font-mono text-[#57534A]">NGUỒN THAM CHIẾU &amp; BẢN QUYỀN</div>
              <div className="text-sm font-medium text-[#1B1A17]">
                {source.title} — {source.author} ({source.year})
              </div>
              <div>Trạng thái bản quyền: {formatLicenceStatus(source.licence_status)}</div>
              {source.notes && <p className="text-[#57534A] pt-1">{source.notes}</p>}
            </section>
          )}

          {relatedRecipes.length > 0 && (
            <section className="space-y-3 pt-2">
              <h3 className="font-serif text-xl font-semibold text-[#1B1A17]">Công thức có sử dụng {item.name}</h3>
              <div className="divide-y divide-[#DDD7CA] border-y border-[#DDD7CA]">
                {relatedRecipes.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onNavigate(`/cong-thuc/${r.slug}`)}
                    className="w-full text-left py-3 flex items-center justify-between gap-4 hover:text-[#1B4D3E] cursor-pointer"
                  >
                    <span className="font-medium text-sm">{r.name}</span>
                    <span className="text-xs text-[#57534A] whitespace-nowrap shrink-0">Mùa {r.season} →</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
