import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { Food, QuizQuestion, Recipe, SearchResult } from '../../core/domain/types';
import { toAsciiFold } from '../../core/domain/ymyl';
import { MedicalSafetyBanner } from '../components/EditorialParts';
import { api } from '../lib/api';

const SEASONAL_GUIDES: Record<
  string,
  { title: string; principle: string; cooking: string; querySeason: string }
> = {
  Xuân: {
    title: 'Mùa Xuân — Thanh nhẹ, dưỡng Can khí',
    principle:
      'Thời tiết ấm dần, ưu tiên rau lá xanh tươi (cải bó xôi, rau mầm), vị ngọt nhẹ và chút chua tự nhiên; giảm đồ quá béo mặn tồn đọng từ mùa đông.',
    cooking: 'Hấp nhanh, chần sơ, xào ít dầu lửa vừa.',
    querySeason: 'Xuân',
  },
  Hạ: {
    title: 'Mùa Hạ — Thanh mát, giữ nước và dưỡng Tâm',
    principle:
      'Khí hậu nóng ẩm, chọn món thanh đạm dễ tiêu (hạt ý dĩ, hạt sen, rau củ nấu canh thanh), tuyệt đối tránh lạm dụng nước đá lạnh gây tổn thương Tỳ Vị.',
    cooking: 'Nấu canh thanh, luộc, hấp cách thủy.',
    querySeason: 'Hạ',
  },
  Thu: {
    title: 'Mùa Thu — Nhuận táo, dưỡng Phế khí',
    principle:
      'Trời hanh khô dễ khô họng, ưu tiên củ sen, hạt sen, nấm, bí đỏ và các món cháo ấm dịu để nuôi niêm mạc hô hấp.',
    cooking: 'Hầm mềm, ninh cháo lửa nhỏ.',
    querySeason: 'Thu',
  },
  Đông: {
    title: 'Mùa Đông — Ôn ấm, dưỡng Thận và tích năng lượng',
    principle:
      'Nhiệt độ giảm sâu, tăng cường đậu đen, đậu đỏ, mè đen, gạo lứt ninh mềm và gia vị ấm vừa phải (gừng tươi, nghệ vàng) để giữ ấm cơ thể.',
    cooking: 'Ninh nồi đất, nấu áp suất, sao vàng hãm ấm.',
    querySeason: 'Đông',
  },
};

export function ToolsPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [season, setSeason] = useState<string>('Thu');
  const [seasonRecipes, setSeasonRecipes] = useState<Recipe[]>([]);
  const [seasonFoods, setSeasonFoods] = useState<Food[]>([]);

  // Tool 3: Taste & Health Goal Matcher
  const [allRecipes, setAllRecipes] = useState<Recipe[]>([]);
  const [allFoods, setAllFoods] = useState<Food[]>([]);
  const [tastePref, setTastePref] = useState<'all' | 'thanh-mat' | 'on-am' | 'bui-hat'>('all');
  const [goalPref, setGoalPref] = useState<string>('all');
  const [avoidPref, setAvoidPref] = useState<string>('');

  useEffect(() => {
    Promise.all([api.listQuizQuestions(), api.listRecipes(), api.listFoods()]).then(([qRes, rRes, fRes]) => {
      setQuestions(qRes.items);
      setAllRecipes(rRes.items);
      setAllFoods(fRes.items);
    });
  }, []);

  useEffect(() => {
    Promise.all([api.listRecipes({ season }), api.listFoods({ season })]).then(([rRes, fRes]) => {
      setSeasonRecipes(rRes.items);
      setSeasonFoods(fRes.items);
    });
  }, [season]);

  const matchedRecipes = useMemo(() => {
    return allRecipes.filter((r) => {
      const hay = toAsciiFold(`${r.name} ${r.cooking_method} ${r.yin_yang_note} ${r.five_element_balance}`);
      const goalHay = toAsciiFold(`${r.health_goal} ${r.target_organs} ${r.modern_evidence_note}`);
      const avoidHay = toAsciiFold(r.who_should_avoid);

      if (tastePref === 'thanh-mat' && !/(canh|hap|luoc|thanh|mat|luong|han|salat|cu sen|bi đao|bi dao)/.test(hay)) {
        return false;
      }
      if (tastePref === 'on-am' && !/(chao|ham|ninh|sup|on|am|gung|nghe|tieu hoa)/.test(hay)) {
        return false;
      }
      if (tastePref === 'bui-hat' && !/(gao lut|dau|me|hat|yen mach|ke|ngu coc)/.test(hay)) {
        return false;
      }
      if (goalPref !== 'all' && !goalHay.includes(toAsciiFold(goalPref))) {
        return false;
      }
      if (avoidPref && avoidHay.includes(toAsciiFold(avoidPref))) {
        return false;
      }
      return true;
    });
  }, [allRecipes, tastePref, goalPref, avoidPref]);

  const matchedFoods = useMemo(() => {
    return allFoods.filter((f) => {
      const text = toAsciiFold(`${f.name} ${f.flavors} ${f.category} ${f.modern_evidence_note} ${f.organs}`);
      const cautionText = toAsciiFold(f.cautions);

      if (tastePref === 'thanh-mat' && !['hàn', 'lương'].includes(f.nature)) return false;
      if (tastePref === 'on-am' && !['ôn', 'nhiệt', 'bình'].includes(f.nature)) return false;
      if (tastePref === 'bui-hat' && !/(ngu coc|dau|hat|me|cu)/.test(toAsciiFold(f.category))) return false;
      if (goalPref !== 'all' && !text.includes(toAsciiFold(goalPref))) return false;
      if (avoidPref && cautionText.includes(toAsciiFold(avoidPref))) return false;
      return true;
    });
  }, [allFoods, tastePref, goalPref, avoidPref]);

  const answeredCount = Object.keys(answers).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;
  const totalScore = Object.values(answers).reduce((sum, v) => sum + v, 0);

  const tendencyResult =
    totalScore <= -3
      ? {
          label: 'Thiên hướng Hàn (dễ lạnh, tiêu hoá nhạy cảm đồ sống lạnh)',
          advice:
            'Ưu tiên món nấu chín ấm (cháo gạo lứt đậu đỏ, súp bí đỏ gừng nghệ), hạn chế đồ uống đá lạnh và rau sống quá nhiều vào buổi tối.',
        }
      : totalScore >= 3
      ? {
          label: 'Thiên hướng Nhiệt (hay nóng trong, dễ khát nước)',
          advice:
            'Ưu tiên món hấp, canh thanh mát (canh củ sen hạt sen, cải bó xôi chần, đậu đen nấu nhạt), giảm đồ chiên rán, cay nồng và hạn chế muối đậm.',
        }
      : {
          label: 'Thiên hướng Trung hoà (tương đối cân bằng)',
          advice:
            'Duy trì khẩu phần đa dạng ngũ cốc nguyên hạt, đậu hạt, rau củ đúng mùa và thay đổi cách nấu nhẹ nhàng theo tiết khí.',
        };

  const handleOptionalAnonymousSave = async () => {
    setSaving(true);
    setSavedNotice(null);
    try {
      await api.saveQuizResult({ tendency: tendencyResult.label, score_yin_yang: totalScore });
      setSavedNotice('Đã lưu kết quả ẩn danh (chỉ lưu điểm tổng hợp, không gắn danh tính cá nhân).');
    } catch {
      setSavedNotice('Không thể lưu kết quả lúc này.');
    } finally {
      setSaving(false);
    }
  };

  const activeSeason = SEASONAL_GUIDES[season];

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-14">
      <header className="space-y-3 border-b border-[#DDD7CA] pb-6">
        <div className="text-xs font-mono text-[#57534A]">CÔNG CỤ TƯƠNG TÁC THAM KHẢO</div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1B1A17]">
          Trắc nghiệm thể trạng, Thực đơn theo mùa &amp; Bộ lọc khẩu vị — mục tiêu
        </h1>
        <p className="text-[#4A463E] max-w-3xl leading-relaxed">
          Toàn bộ bài trắc nghiệm chạy trực tiếp trên trình duyệt của bạn, không gửi dữ liệu sức khoẻ lên máy chủ trừ khi
          bạn chủ động bấm nút lưu thống kê ẩn danh.
        </p>
      </header>

      {/* Tool 1: Constitution Tendency Quiz */}
      <section className="space-y-6">
        <div className="space-y-2">
          <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">01. Trắc nghiệm thiên hướng thể trạng</h2>
          <div className="bg-[#FDF7EC] border border-[#DFC48C] rounded-md p-4 text-xs text-[#6B3F0E] leading-relaxed">
            <strong className="font-semibold">Miễn trừ bắt buộc:</strong> Các bảng tự đánh giá &ldquo;thể hàn / thể
            nhiệt&rdquo; theo Đông y chỉ mang tính chất tham khảo chọn món ăn hằng ngày,{' '}
            <strong className="font-semibold">không phải công cụ chẩn đoán y khoa đã được kiểm chứng</strong>. Nếu có
            triệu chứng bệnh lý, vui lòng thăm khám bác sĩ.
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-5">
            {questions.map((q) => (
              <fieldset key={q.id} className="bg-white border border-[#DDD7CA] rounded-md p-5 space-y-3">
                <legend className="text-sm font-semibold text-[#1B1A17] px-1">
                  Câu {q.order_index}. {q.prompt}
                </legend>
                <div className="space-y-2">
                  {q.options.map((opt, idx) => {
                    const checked = answers[q.id] === opt.score;
                    return (
                      <label
                        key={idx}
                        className={`flex items-start gap-3 p-3 rounded border text-sm cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#1B4D3E]/8 border-[#1B4D3E] text-[#1B1A17]'
                            : 'bg-[#F8F6F1] border-[#ECE8DF] text-[#4A463E] hover:border-[#CFC8B9]'
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={checked}
                          onChange={() => {
                            setAnswers((prev) => ({ ...prev, [q.id]: opt.score }));
                            setSavedNotice(null);
                          }}
                          className="mt-1 accent-[#1B4D3E]"
                        />
                        <span>{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-white border border-[#DDD7CA] rounded-md p-6 space-y-4 sticky top-24">
              <div className="text-xs font-mono text-[#57534A] tabular-nums">
                TIẾN ĐỘ TRẢ LỜI: {answeredCount}/{questions.length}
              </div>

              {allAnswered ? (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <div className="text-xs text-[#57534A]">Thiên hướng tham khảo (chỉ trên trình duyệt):</div>
                    <h3 className="font-serif text-xl font-semibold text-[#1B4D3E]">{tendencyResult.label}</h3>
                    <div className="font-mono text-xs tabular-nums text-[#57534A]">
                      Điểm cân bằng: {totalScore > 0 ? `+${totalScore}` : totalScore}
                    </div>
                  </div>
                  <p className="text-sm text-[#4A463E] leading-relaxed">{tendencyResult.advice}</p>

                  <div className="pt-3 border-t border-[#ECE8DF] space-y-3">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleOptionalAnonymousSave}
                      className="w-full px-4 py-2 text-xs font-medium text-[#1B1A17] bg-[#F2EFE7] border border-[#CFC8B9] hover:border-[#1B4D3E] rounded-md cursor-pointer disabled:opacity-50"
                    >
                      {saving ? 'Đang lưu…' : 'Lưu ẩn danh thống kê (tuỳ chọn)'}
                    </button>
                    {savedNotice && <p className="text-xs text-[#1B4D3E]">{savedNotice}</p>}
                    <button
                      type="button"
                      onClick={() => {
                        setAnswers({});
                        setSavedNotice(null);
                      }}
                      className="w-full text-xs text-[#57534A] hover:text-[#1B1A17] cursor-pointer"
                    >
                      Làm lại trắc nghiệm
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-[#57534A] leading-relaxed">
                  Hãy hoàn thành cả {questions.length} câu hỏi bên trái để xem gợi ý định hướng chọn món ăn phù hợp.
                </p>
              )}
            </div>
          </aside>
        </div>
      </section>

      {/* Tool 2: Seasonal Menu Planner */}
      <section className="space-y-6 border-t border-[#DDD7CA] pt-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">02. Gợi ý thực đơn theo mùa / tiết khí</h2>
            <p className="text-sm text-[#57534A] mt-1">
              Chọn mùa hiện tại để xem nguyên tắc dưỡng sinh và món ăn tương ứng trong thư viện.
            </p>
          </div>

          <div className="inline-flex items-center p-1 bg-[#E5E0D5] rounded-md self-start">
            {Object.keys(SEASONAL_GUIDES).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSeason(s)}
                className={`px-4 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  season === s ? 'bg-white text-[#1B1A17] shadow-xs' : 'text-[#57534A] hover:text-[#1B1A17]'
                }`}
              >
                Mùa {s}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#DDD7CA] rounded-md p-6 space-y-6">
          <div className="space-y-2 border-b border-[#ECE8DF] pb-4">
            <h3 className="font-serif text-2xl font-semibold text-[#1B1A17]">{activeSeason.title}</h3>
            <p className="text-sm text-[#4A463E] leading-relaxed">{activeSeason.principle}</p>
            <div className="text-xs text-[#1B4D3E]">
              <strong>Kỹ thuật nấu ưu tiên:</strong> {activeSeason.cooking}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <div className="text-xs font-mono text-[#57534A]">MÓN ĂN GỢI Ý MÙA {season.toUpperCase()}</div>
              <div className="divide-y divide-[#ECE8DF]">
                {seasonRecipes.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onNavigate(`/cong-thuc/${r.slug}`)}
                    className="w-full text-left py-3 hover:text-[#1B4D3E] cursor-pointer"
                  >
                    <div className="font-medium text-sm">{r.name}</div>
                    <div className="text-xs text-[#57534A] mt-0.5">
                      {r.cooking_method} · {r.health_goal}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-mono text-[#57534A]">NGUYÊN LIỆU ĐÚNG MÙA</div>
              <div className="divide-y divide-[#ECE8DF]">
                {seasonFoods.slice(0, 5).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onNavigate(`/thuc-pham/${f.slug}`)}
                    className="w-full text-left py-3 hover:text-[#1B4D3E] cursor-pointer"
                  >
                    <div className="font-medium text-sm">{f.name}</div>
                    <div className="text-xs text-[#57534A] mt-0.5">
                      Hành {f.five_element} · Tính {f.nature} · {f.flavors}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tool 3: Taste & Health Goal Matcher */}
      <section className="space-y-6 border-t border-[#DDD7CA] pt-10">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">
            03. Bộ lọc &ldquo;Món hợp khẩu vị và mục tiêu&rdquo;
          </h2>
          <p className="text-sm text-[#57534A] mt-1">
            Kết hợp khẩu vị mong muốn, mục tiêu phòng bệnh và nhóm cần tránh để tìm công thức cùng nguyên liệu phù hợp ngay
            trong kho dữ liệu.
          </p>
        </div>

        <div className="bg-white border border-[#DDD7CA] rounded-md p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <label className="space-y-1.5 block">
              <span className="font-mono text-[#57534A]">KHẨU VỊ / TÍNH KHÍ</span>
              <select
                value={tastePref}
                onChange={(e) => setTastePref(e.target.value as typeof tastePref)}
                className="w-full px-3 py-2.5 bg-[#F8F6F1] border border-[#CFC8B9] rounded-md text-sm text-[#1B1A17]"
              >
                <option value="all">Tất cả khẩu vị</option>
                <option value="thanh-mat">Thanh mát, nhẹ bụng (canh, hấp, tính lương/hàn)</option>
                <option value="on-am">Ôn ấm, êm dạ dày (cháo, hầm mềm, gừng nghệ)</option>
                <option value="bui-hat">Bùi béo tự nhiên (ngũ cốc nguyên hạt, đậu, mè)</option>
              </select>
            </label>

            <label className="space-y-1.5 block">
              <span className="font-mono text-[#57534A]">MỤC TIÊU SỨC KHOẺ</span>
              <select
                value={goalPref}
                onChange={(e) => setGoalPref(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F8F6F1] border border-[#CFC8B9] rounded-md text-sm text-[#1B1A17]"
              >
                <option value="all">Tất cả mục tiêu</option>
                <option value="huyet ap">Hỗ trợ huyết áp &amp; tim mạch</option>
                <option value="duong huyet">Ổn định đường huyết</option>
                <option value="mo mau">Hỗ trợ kiểm soát mỡ máu</option>
                <option value="tieu hoa">Êm dịu tiêu hoá &amp; giấc ngủ</option>
                <option value="ho hap">Nhuận phế, hô hấp &amp; đề kháng</option>
              </select>
            </label>

            <label className="space-y-1.5 block">
              <span className="font-mono text-[#57534A]">LOẠI TRỪ NHÓM CẦN TRÁNH</span>
              <select
                value={avoidPref}
                onChange={(e) => setAvoidPref(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F8F6F1] border border-[#CFC8B9] rounded-md text-sm text-[#1B1A17]"
              >
                <option value="">Không loại trừ thêm</option>
                <option value="than">Người bệnh thận mạn cần hạn chế kali / phốt pho</option>
                <option value="da day">Người đang viêm loét dạ dày cấp / trào ngược</option>
                <option value="duong huyet">Người cần kiểm soát chặt tinh bột / đường huyết</option>
                <option value="gut">Người tăng acid uric / bệnh gút cấp</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2 border-t border-[#ECE8DF]">
            <div className="lg:col-span-7 space-y-3">
              <div className="text-xs font-mono text-[#57534A] tabular-nums">
                CÔNG THỨC PHÙ HỢP ({matchedRecipes.length}/{allRecipes.length})
              </div>
              {matchedRecipes.length === 0 ? (
                <p className="text-sm text-[#57534A] py-4">
                  Chưa có công thức khớp đồng thời tất cả điều kiện. Hãy nới lỏng mục tiêu hoặc khẩu vị.
                </p>
              ) : (
                <div className="divide-y divide-[#ECE8DF]">
                  {matchedRecipes.slice(0, 6).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onNavigate(`/cong-thuc/${r.slug}`)}
                      className="w-full text-left py-3.5 hover:text-[#1B4D3E] cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif text-lg font-semibold text-[#1B1A17]">{r.name}</span>
                        <span className="text-xs font-mono text-[#57534A] tabular-nums shrink-0">
                          {r.prep_time_minutes} phút · Mùa {r.season}
                        </span>
                      </div>
                      <div className="text-xs text-[#4A463E]">{r.health_goal}</div>
                      <div className="text-xs text-[#7C4D1E]">Lưu ý tránh/thận trọng: {r.who_should_avoid}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-3">
              <div className="text-xs font-mono text-[#57534A] tabular-nums">
                THỰC PHẨM GỢI Ý PHỐI HỢP ({matchedFoods.length}/{allFoods.length})
              </div>
              {matchedFoods.length === 0 ? (
                <p className="text-sm text-[#57534A] py-4">Không có nguyên liệu trùng khớp bộ lọc hiện tại.</p>
              ) : (
                <div className="divide-y divide-[#ECE8DF]">
                  {matchedFoods.slice(0, 6).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onNavigate(`/thuc-pham/${f.slug}`)}
                      className="w-full text-left py-3 hover:text-[#1B4D3E] cursor-pointer"
                    >
                      <div className="font-medium text-sm text-[#1B1A17]">{f.name}</div>
                      <div className="text-xs text-[#57534A] mt-0.5">
                        {f.category} · Tính {f.nature} · Hành {f.five_element} · {f.flavors}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <MedicalSafetyBanner compact />
    </div>
  );
}

export function SearchPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const runSearch = async (term: string) => {
    const clean = term.trim();
    if (!clean) {
      setResults([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.search(clean);
      setResults(res.items);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query);
  };

  const resolveRoute = (r: SearchResult): string => {
    switch (r.entity_type) {
      case 'food':
        return `/thuc-pham/${r.slug}`;
      case 'herb':
        return `/duoc-thao/${r.slug}`;
      case 'recipe':
        return `/cong-thuc/${r.slug}`;
      case 'article':
        return `/bai-viet/${r.slug}`;
      case 'condition':
        return r.slug ? `/phong-benh#${r.slug}` : '/phong-benh';
      default:
        return r.slug ? `/danh-y/${r.slug}` : '/y-van-co';
    }
  };

  const formatEntityLabel = (r: SearchResult): string => {
    const raw = (r.meta || '').trim();
    const labelMap: Record<SearchResult['entity_type'], string> = {
      food: 'Thực phẩm',
      herb: 'Dược thảo',
      recipe: 'Công thức món ăn',
      condition: 'Phòng bệnh chủ động',
      article: 'Bài viết chuyên đề',
      knowledge: 'Tri thức y văn',
    };
    if (!raw || raw === r.entity_type) {
      return labelMap[r.entity_type] ?? raw;
    }
    return raw;
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-10 space-y-8">
      <header className="space-y-2 border-b border-[#DDD7CA] pb-6">
        <div className="text-xs font-mono text-[#57534A]">TÌM KIẾM TOÀN VĂN FTS5 (HỖ TRỢ KHÔNG DẤU)</div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1B1A17]">
          Tra cứu thực phẩm, dược thảo, công thức, phòng bệnh &amp; y văn
        </h1>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#57534A] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ví dụ: gao lut, huyet ap, roi loan chuyen hoa, cam thao, cu sen..."
            className="w-full pl-10 pr-4 py-3 bg-white border border-[#CFC8B9] focus:border-[#1B4D3E] focus:outline-none rounded-md text-sm"
          />
        </div>
        <button
          type="submit"
          className="px-6 py-3 text-sm font-medium text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
        >
          Tìm kiếm
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-3 text-xs text-[#57534A]">
        <span>Gợi ý tra cứu không dấu:</span>
        {['gao lut', 'huyet ap', 'cam thao', 'cu sen', 'mo mau', 'gan nhiem mo'].map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => {
              setQuery(sample);
              runSearch(sample);
            }}
            className="text-[#1B4D3E] hover:underline cursor-pointer"
          >
            {sample}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-sm text-[#57534A] py-8">Đang tìm kiếm trong chỉ mục…</div>
      ) : searched ? (
        results.length === 0 ? (
          <div className="py-10 text-sm text-[#57534A] border-t border-[#DDD7CA]">
            Không tìm thấy kết quả phù hợp cho &ldquo;{query}&rdquo;. Hãy thử từ khoá ngắn gọn hơn.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-xs text-[#57534A] tabular-nums">
              Tìm thấy {results.length} kết quả cho &ldquo;{query}&rdquo;
            </div>
            <div className="divide-y divide-[#DDD7CA] border-y border-[#DDD7CA]">
              {results.map((r) => (
                <article
                  key={`${r.entity_type}-${r.entity_id}`}
                  onClick={() => onNavigate(resolveRoute(r))}
                  className="py-4 space-y-1 hover:bg-[#F2EFE7]/60 px-3 -mx-3 transition-colors cursor-pointer"
                >
                  <div className="text-xs text-[#1B4D3E] font-medium">{formatEntityLabel(r)}</div>
                  <h2 className="font-serif text-xl font-semibold text-[#1B1A17]">{r.title}</h2>
                  <p className="text-xs text-[#4A463E] leading-relaxed">{r.snippet}</p>
                </article>
              ))}
            </div>
          </div>
        )
      ) : null}
    </div>
  );
}
