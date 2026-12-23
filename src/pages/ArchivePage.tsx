import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { ClassicalMaster, KnowledgeUnit, Source } from '../../core/domain/types';
import { MedicalSafetyBanner, formatLicenceStatus } from '../components/EditorialParts';
import { api } from '../lib/api';

export function ArchivePage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [masters, setMasters] = useState<ClassicalMaster[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.listMasters(), api.listSources()])
      .then(([mRes, sRes]) => {
        setMasters(mRes.items);
        setSources(sRes.items);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-12">
      <header className="space-y-3 border-b border-[#DDD7CA] pb-6">
        <div className="text-xs font-mono text-[#57534A]">KHO TRI THỨC NGUỒN CỔ &amp; DÒNG THỜI GIAN</div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1B1A17]">
          Từ Hoàng Đế Nội Kinh, Tuệ Tĩnh, Hải Thượng Lãng Ông đến Ohsawa
        </h1>
        <p className="text-[#4A463E] max-w-3xl leading-relaxed">
          Mọi nội dung từ y văn cổ và tác phẩm hiện đại đều được diễn đạt lại độc lập, ghi rõ tác giả, niên đại và tình
          trạng bản quyền — tuyệt đối không sao chép bản dịch tiếng Việt còn bản quyền.
        </p>
      </header>

      {loading ? (
        <div className="py-12 text-sm text-[#57534A]">Đang tải dòng thời gian y văn…</div>
      ) : (
        <>
          {/* Chronological Timeline */}
          <section className="space-y-6">
            <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">01. Dòng thời gian danh y &amp; tư tưởng dưỡng sinh</h2>
            <div className="divide-y divide-[#DDD7CA] border-y border-[#DDD7CA]">
              {masters.map((m, idx) => (
                <article
                  key={m.slug}
                  onClick={() => onNavigate(`/danh-y/${m.slug}`)}
                  className="py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 hover:bg-[#F2EFE7]/60 px-4 -mx-4 transition-colors cursor-pointer"
                >
                  <div className="lg:col-span-3 space-y-1">
                    <div className="font-mono text-xs text-[#1B4D3E] tabular-nums">
                      {String(idx + 1).padStart(2, '0')} / {m.years}
                    </div>
                    <div className="text-xs text-[#57534A]">
                      {m.era} · {m.origin}
                    </div>
                  </div>

                  <div className="lg:col-span-9 space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-serif text-2xl font-semibold text-[#1B1A17]">
                        {m.name}{' '}
                        <span className="text-base font-normal italic text-[#57534A]">({m.courtesy_name})</span>
                      </h3>
                      <span className="text-xs font-medium text-[#1B4D3E] whitespace-nowrap shrink-0">
                        Xem hồ sơ &amp; trích dẫn →
                      </span>
                    </div>
                    <p className="text-sm text-[#4A463E] leading-relaxed">{m.summary}</p>
                    <div className="text-xs text-[#57534A]">
                      Tác phẩm tiêu biểu: <span className="text-[#1B1A17]">{m.key_works.join(' · ')}</span>
                    </div>
                    {m.caution_note && (
                      <div className="mt-2 p-3 bg-[#FDF7EC] border border-[#DFC48C] rounded text-xs text-[#6B3F0E]">
                        {m.caution_note}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Transparent Source & Copyright Register */}
          <section className="space-y-5">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">02. Danh mục nguồn &amp; trạng thái bản quyền</h2>
              <p className="text-sm text-[#57534A] mt-1">
                Nguồn thuộc diện còn bản quyền hoặc chưa xác minh không được trích dẫn nguyên văn dài và không nạp nguyên
                văn vào trợ lý AI.
              </p>
            </div>

            <div className="overflow-x-auto bg-white border border-[#DDD7CA] rounded-md">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#DDD7CA] bg-[#F2EFE7] text-xs font-mono text-[#57534A]">
                    <th className="py-3 px-4">Tác phẩm / Nguồn</th>
                    <th className="py-3 px-4">Tác giả &amp; Niên đại</th>
                    <th className="py-3 px-4">Bản quyền (licence_status)</th>
                    <th className="py-3 px-4">Ghi chú sử dụng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DF] text-xs sm:text-sm">
                  {sources.map((s) => (
                    <tr key={s.id} className="align-top">
                      <td className="py-3.5 px-4 font-medium text-[#1B1A17]">{s.title}</td>
                      <td className="py-3.5 px-4 text-[#4A463E]">
                        {s.author} · <span className="tabular-nums">{s.year}</span>
                      </td>
                      <td className="py-3.5 px-4 text-[#1B4D3E]">{formatLicenceStatus(s.licence_status)}</td>
                      <td className="py-3.5 px-4 text-[#57534A] max-w-md">{s.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export function MasterDetailPage({
  slug,
  onNavigate,
}: {
  slug: string;
  onNavigate: (path: string) => void;
}) {
  const [master, setMaster] = useState<ClassicalMaster | null>(null);
  const [sources, setSources] = useState<Source[]>([]);
  const [units, setUnits] = useState<KnowledgeUnit[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    api
      .getMaster(slug)
      .then((res) => {
        setMaster(res.master);
        setSources(res.sources);
        setUnits(res.knowledgeUnits);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Không tìm thấy hồ sơ danh y.'));
  }, [slug]);

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-16 space-y-4">
        <h1 className="font-serif text-3xl font-semibold">Không tìm thấy hồ sơ</h1>
        <p className="text-[#57534A]">{error}</p>
        <button
          type="button"
          onClick={() => onNavigate('/y-van-co')}
          className="text-sm text-[#1B4D3E] hover:underline cursor-pointer"
        >
          ← Quay lại Kho tri thức nguồn cổ
        </button>
      </div>
    );
  }

  if (!master) {
    return <div className="max-w-4xl mx-auto px-6 py-16 text-sm text-[#57534A]">Đang tải tiểu sử danh y…</div>;
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
      <button
        type="button"
        onClick={() => onNavigate('/y-van-co')}
        className="inline-flex items-center gap-2 text-sm text-[#57534A] hover:text-[#1B1A17] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Quay lại Dòng thời gian Y văn cổ</span>
      </button>

      <header className="space-y-3 border-b border-[#DDD7CA] pb-6">
        <div className="text-xs font-mono text-[#57534A]">
          TIỂU SỬ &amp; TƯ TƯỞNG DƯỠNG SINH · {master.era.toUpperCase()} · {master.years}
        </div>
        <h1 className="font-serif text-4xl font-semibold text-[#1B1A17]">{master.name}</h1>
        <div className="text-sm text-[#57534A]">
          Danh hiệu / Hiệu: {master.courtesy_name} · Xuất xứ: {master.origin}
        </div>
      </header>

      {master.caution_note && (
        <div className="bg-[#FDF7EC] border border-[#DFC48C] rounded-md p-5 text-sm text-[#6B3F0E] leading-relaxed">
          {master.caution_note}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          <section className="space-y-3">
            <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">Tổng quan lịch sử</h2>
            <p className="text-[#1B1A17] leading-relaxed max-w-prose">{master.summary}</p>
          </section>

          <section className="space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">
              Các ý chính về ẩm thực dưỡng sinh (diễn đạt lại có trích dẫn)
            </h2>
            <ul className="space-y-3">
              {master.core_ideas.map((idea, i) => (
                <li key={i} className="bg-white border border-[#DDD7CA] rounded-md p-5 text-sm leading-relaxed text-[#1B1A17]">
                  <span className="font-mono text-xs text-[#1B4D3E] mr-2">0{i + 1}.</span>
                  {idea}
                </li>
              ))}
            </ul>
          </section>

          {units.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">Đơn vị tri thức đã biên mục</h2>
              <div className="space-y-3">
                {units.map((u) => (
                  <div key={u.id} className="bg-[#F2EFE7] border border-[#DDD7CA] rounded-md p-5 space-y-2 text-sm">
                    <div className="text-xs font-mono text-[#57534A]">
                      LỚP: {u.layer === 'classic' ? 'Y VĂN CỔ' : u.layer === 'practice' ? 'THỰC HÀNH' : 'HIỆN ĐẠI'} ·{' '}
                      {u.location}
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-[#1B1A17]">{u.title}</h3>
                    <p className="text-[#4A463E] leading-relaxed">{u.summary}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#DDD7CA] rounded-md p-5 space-y-3">
            <div className="text-xs font-mono text-[#57534A]">TÁC PHẨM TIÊU BIỂU</div>
            <ul className="space-y-2 text-sm text-[#1B1A17]">
              {master.key_works.map((w) => (
                <li key={w} className="border-b border-[#ECE8DF] pb-2 last:border-b-0 last:pb-0">
                  {w}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#F2EFE7] border border-[#DDD7CA] rounded-md p-5 space-y-3 text-xs">
            <div className="font-mono text-[#57534A]">NGUỒN GHI NHẬN &amp; BẢN QUYỀN</div>
            {sources.map((s) => (
              <div key={s.id} className="space-y-1 border-b border-[#DDD7CA] pb-3 last:border-b-0 last:pb-0">
                <div className="font-medium text-[#1B1A17] text-sm">{s.title}</div>
                <div className="text-[#1B4D3E]">{formatLicenceStatus(s.licence_status)}</div>
                <div className="text-[#57534A]">{s.notes}</div>
              </div>
            ))}
          </div>

          <MedicalSafetyBanner compact />
        </aside>
      </div>
    </div>
  );
}
