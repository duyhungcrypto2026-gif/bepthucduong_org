import { useState } from 'react';
import { Menu, Search, ShieldAlert, X } from 'lucide-react';
import type { LicenceStatus, RiskLevel } from '../../core/domain/types';
import { PWAInstallButton } from './PwaControls';

export interface NavProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

const NAV_LINKS = [
  { href: '/thu-vien', label: 'Thư viện' },
  { href: '/cong-thuc', label: 'Công thức' },
  { href: '/y-van-co', label: 'Y văn cổ' },
  { href: '/phong-benh', label: 'Phòng bệnh' },
  { href: '/tai-lieu-mien-phi', label: 'Tài liệu' },
  { href: '/cong-cu', label: 'Công cụ' },
];

export function TopBar({ currentPath, onNavigate }: NavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <header className="no-print sticky top-0 z-40 bg-[#F8F6F1]/95 backdrop-blur-sm border-b border-[#DDD7CA]">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            go('/');
          }}
          className="font-serif text-xl font-semibold tracking-tight text-[#1B1A17] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4D3E]"
        >
          Bếp Thực Dưỡng
        </a>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534A]" aria-label="Điều hướng chính">
          {NAV_LINKS.map((link) => {
            const active =
              currentPath === link.href ||
              (link.href === '/thu-vien' && (currentPath.startsWith('/thuc-pham/') || currentPath.startsWith('/duoc-thao/'))) ||
              (link.href === '/cong-thuc' && currentPath.startsWith('/cong-thuc/')) ||
              (link.href === '/y-van-co' && currentPath.startsWith('/danh-y/')) ||
              (link.href === '/phong-benh' && currentPath.startsWith('/bai-viet/')) ||
              (link.href === '/tai-lieu-mien-phi' && currentPath.startsWith('/tai-lieu-mien-phi/'));

            return (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  go(link.href);
                }}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b ${
                  active
                    ? 'text-[#1B4D3E] border-[#1B4D3E]'
                    : 'border-transparent hover:text-[#1B1A17] hover:border-[#B8B0A0]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => go('/tim-kiem')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D3E]"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tìm kiếm</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Đóng trình đơn' : 'Mở trình đơn'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#1B1A17] border border-[#DDD7CA] rounded-md"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="md:hidden border-t border-[#DDD7CA] bg-[#F8F6F1] px-6 py-4 flex flex-col gap-3">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                go(link.href);
              }}
              className="py-2 text-sm font-medium text-[#1B1A17] border-b border-[#ECE8DF]"
            >
              {link.label}
            </a>
          ))}
          <a
            href="/admin"
            onClick={(e) => {
              e.preventDefault();
              go('/admin');
            }}
            className="py-2 text-sm font-medium text-[#57534A]"
          >
            Khu quản trị biên tập
          </a>
        </nav>
      )}
    </header>
  );
}

export function MedicalSafetyBanner({ compact = false }: { compact?: boolean }) {
  return (
    <aside
      role="note"
      aria-label="Lưu ý an toàn sức khoẻ"
      className={`print-break-avoid bg-[#FDF7EC] border border-[#DFC48C] rounded-md text-[#6B3F0E] ${
        compact ? 'px-4 py-3 text-xs leading-relaxed' : 'px-5 py-4 text-sm leading-relaxed'
      }`}
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0 text-[#8A4F12]" aria-hidden="true" />
        <p>
          <strong className="font-semibold text-[#563109]">Lưu ý an toàn YMYL: </strong>
          Kiến thức trên Bếp Thực Dưỡng nhằm hỗ trợ ăn uống cân bằng và chủ động phòng bệnh từ xa,{' '}
          <strong className="font-semibold">không thay thế khám chữa bệnh hay thuốc điều trị</strong>. Người đang điều
          trị bệnh mạn tính tuyệt đối không tự ý ngừng thuốc hoặc áp dụng các chế độ ăn đơn điệu cực đoan.
        </p>
      </div>
    </aside>
  );
}

export function YinYangScale({ score }: { score: number }) {
  const clamped = Math.max(-5, Math.min(5, score));
  const pct = ((clamped + 5) / 10) * 100;
  const label =
    clamped <= -3
      ? 'Âm rõ'
      : clamped < 0
      ? 'Hơi Âm'
      : clamped === 0
      ? 'Trung bình'
      : clamped <= 2
      ? 'Hơi Dương'
      : 'Dương rõ';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs text-[#57534A]">
        <span>Âm (−5)</span>
        <span className="font-mono tabular-nums font-medium text-[#1B1A17]">
          {clamped > 0 ? `+${clamped}` : clamped} · {label}
        </span>
        <span>Dương (+5)</span>
      </div>
      <div className="relative h-1.5 w-full bg-[#ECE8DF] rounded-full overflow-hidden">
        <div
          className="absolute inset-y-0 left-1/2 w-px bg-[#B8B0A0]"
          aria-hidden="true"
        />
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border border-white"
          style={{
            left: `${pct}%`,
            backgroundColor: clamped < 0 ? '#2A4B6C' : clamped > 0 ? '#7C4D1E' : '#1B4D3E',
          }}
        />
      </div>
    </div>
  );
}

export function formatRiskLevel(risk: RiskLevel): { text: string; toneClass: string } {
  if (risk === 'high') {
    return { text: 'Mức rủi ro: Cao — Cần chuyên gia hướng dẫn', toneClass: 'text-[#8C2D19] font-semibold' };
  }
  if (risk === 'moderate') {
    return { text: 'Mức rủi ro: Trung bình — Chú ý tương tác thuốc', toneClass: 'text-[#7C4D1E] font-medium' };
  }
  return { text: 'Mức rủi ro: Thấp ở liều thực phẩm', toneClass: 'text-[#1B4D3E] font-medium' };
}

export function formatLicenceStatus(status: LicenceStatus): string {
  switch (status) {
    case 'public_domain':
      return 'Phạm vi công cộng (nguyên tác cổ)';
    case 'licensed':
      return 'Tài liệu mở / có trích dẫn hợp lệ';
    case 'copyrighted':
      return 'Còn bản quyền — chỉ tóm tắt ý, không trích dài';
    default:
      return 'Chưa xác minh bản quyền — hạn chế trích dẫn';
  }
}

export function FiveElementMonographSvg() {
  return (
    <div className="w-full h-full min-h-[320px] bg-[#F2EFE7] border border-[#DDD7CA] rounded-md p-6 flex flex-col justify-between">
      <div className="flex items-center justify-between text-xs font-mono text-[#57534A] tabular-nums">
        <span>HÌNH 01 · ĐỒ BIỂU NGŨ HÀNH — ÂM DƯƠNG</span>
        <span>BẢNG QUY CHIẾU</span>
      </div>

      <svg
        viewBox="0 0 360 280"
        className="w-full max-w-[340px] mx-auto my-2"
        role="img"
        aria-label="Biểu đồ tương sinh Ngũ Hành gồm Mộc, Hỏa, Thổ, Kim, Thủy bao quanh vòng tròn Âm Dương"
      >
        {/* Outer archival circles */}
        <circle cx="180" cy="140" r="102" fill="none" stroke="#C8C0B0" strokeWidth="1" strokeDasharray="3 4" />
        <circle cx="180" cy="140" r="64" fill="#F8F6F1" stroke="#DDD7CA" strokeWidth="1" />

        {/* Pentagon connecting Five Elements */}
        <polygon
          points="180,38 277,108 240,222 120,222 83,108"
          fill="none"
          stroke="#1B4D3E"
          strokeOpacity="0.28"
          strokeWidth="1.2"
        />

        {/* Minimal geometric Yin-Yang center */}
        <g transform="translate(180 140)">
          <circle r="34" fill="#F8F6F1" stroke="#1B1A17" strokeWidth="1.3" />
          <path d="M 0 -34 A 34 34 0 0 1 0 34 A 17 17 0 0 1 0 0 A 17 17 0 0 0 0 -34 Z" fill="#1B4D3E" />
          <circle cx="0" cy="-17" r="4.5" fill="#F8F6F1" />
          <circle cx="0" cy="17" r="4.5" fill="#1B4D3E" />
        </g>

        {/* Five Element nodes */}
        {[
          { x: 180, y: 38, name: 'HỎA', sub: 'Tâm · Đắng', color: '#8C3B2B' },
          { x: 277, y: 108, name: 'THỔ', sub: 'Tỳ · Ngọt', color: '#7C4D1E' },
          { x: 240, y: 222, name: 'KIM', sub: 'Phế · Cay', color: '#57534A' },
          { x: 120, y: 222, name: 'THỦY', sub: 'Thận · Mặn', color: '#2A4B6C' },
          { x: 83, y: 108, name: 'MỘC', sub: 'Can · Chua', color: '#1B4D3E' },
        ].map((node) => (
          <g key={node.name}>
            <circle cx={node.x} cy={node.y} r="26" fill="#FFFFFF" stroke={node.color} strokeWidth="1.25" />
            <text
              x={node.x}
              y={node.y - 2}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="600"
              fill={node.color}
              fontFamily="IBM Plex Mono, monospace"
            >
              {node.name}
            </text>
            <text
              x={node.x}
              y={node.y + 11}
              textAnchor="middle"
              fontSize="8.5"
              fill="#57534A"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {node.sub}
            </text>
          </g>
        ))}
      </svg>

      <p className="text-xs font-serif italic text-[#57534A] border-t border-[#DDD7CA] pt-3">
        Mỗi món ăn và thực phẩm đều được đối chiếu đồng thời giữa hệ quy chiếu truyền thống và bằng chứng dinh dưỡng hiện đại.
      </p>
    </div>
  );
}

export function SiteFooter({ onNavigate }: { onNavigate: (path: string) => void }) {
  const go = (path: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <footer className="no-print mt-20 border-t border-[#DDD7CA] bg-[#F2EFE7]">
      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-10 text-sm">
        <div className="md:col-span-2 space-y-3">
          <div className="font-serif text-lg font-semibold text-[#1B1A17]">Bếp Thực Dưỡng — bepthucduong.org</div>
          <p className="text-[#57534A] max-w-md leading-relaxed">
            Chuyên trang kiến thức ăn uống thực dưỡng phòng bệnh mạn tính. Mọi tri thức đều gắn nguồn tham chiếu, phân
            tách ba lớp thông tin và đặt an toàn người đọc lên hàng đầu.
          </p>
          <p className="text-xs text-[#6E695E]">
            Không thu thập dữ liệu sức khoẻ định danh cá nhân · Không quảng cáo thuốc hay thực phẩm chức năng.
          </p>
          <div className="pt-1">
            <PWAInstallButton />
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="text-xs font-mono text-[#57534A]">MINH BẠCH & AN TOÀN</div>
          <ul className="space-y-2 text-[#1B1A17]">
            <li>
              <a href="/gioi-thieu" onClick={go('/gioi-thieu')} className="hover:text-[#1B4D3E]">
                Giới thiệu Ban biên tập
              </a>
            </li>
            <li>
              <a href="/quy-trinh-bien-tap" onClick={go('/quy-trinh-bien-tap')} className="hover:text-[#1B4D3E]">
                Quy trình biên tập & rà soát
              </a>
            </li>
            <li>
              <a href="/mien-tru-trach-nhiem" onClick={go('/mien-tru-trach-nhiem')} className="hover:text-[#1B4D3E]">
                Miễn trừ trách nhiệm y khoa
              </a>
            </li>
            <li>
              <a href="/chinh-sach-rieng-tu" onClick={go('/chinh-sach-rieng-tu')} className="hover:text-[#1B4D3E]">
                Chính sách riêng tư
              </a>
            </li>
            <li>
              <a href="/lien-he" onClick={go('/lien-he')} className="hover:text-[#1B4D3E]">
                Liên hệ & đóng góp chuyên môn
              </a>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <div className="text-xs font-mono text-[#57534A]">TÀI NGUYÊN & QUẢN TRỊ</div>
          <ul className="space-y-2 text-[#1B1A17]">
            <li>
              <a href="/tai-lieu-mien-phi" onClick={go('/tai-lieu-mien-phi')} className="hover:text-[#1B4D3E]">
                Thư viện Tài liệu Động miễn phí
              </a>
            </li>
            <li>
              <a href="/cong-cu" onClick={go('/cong-cu')} className="hover:text-[#1B4D3E]">
                Trắc nghiệm thể trạng &amp; thực đơn mùa
              </a>
            </li>
            <li>
              <a href="/sitemap.xml" className="hover:text-[#1B4D3E]">
                Sơ đồ trang (sitemap.xml)
              </a>
            </li>
            <li>
              <a href="/llms.txt" className="hover:text-[#1B4D3E]">
                Tóm lược chuẩn GEO (llms.txt)
              </a>
            </li>
            <li>
              <a href="/admin" onClick={go('/admin')} className="text-[#1B4D3E] font-medium hover:underline">
                Khu quản trị biên tập (CMS)
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#DDD7CA] py-4 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#6E695E]">
          <span>© 2026 bepthucduong.org — Kiến thức thực dưỡng phòng bệnh có kiểm chứng nguồn.</span>
          <span>Phòng bệnh, không thay thế điều trị y khoa.</span>
        </div>
      </div>
    </footer>
  );
}
