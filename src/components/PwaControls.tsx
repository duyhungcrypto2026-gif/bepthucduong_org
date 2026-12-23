import { useEffect, useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    const ios =
      /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as Window & { MSStream?: unknown }).MSStream;
    setIsIOS(ios);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const promptInstall = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    return outcome === 'accepted';
  };

  return {
    canPrompt: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    promptInstall,
  };
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { canPrompt, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (canPrompt) {
      await promptInstall();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'inline-flex items-center gap-1.5 text-[#1B4D3E] font-medium hover:underline whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#1B4D3E] bg-white border border-[#CFC8B9] hover:border-[#1B4D3E] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Cài ứng dụng tra cứu offline</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hướng dẫn cài ứng dụng Bếp Thực Dưỡng"
          className="fixed inset-0 z-50 bg-[#1B1A17]/40 flex items-center justify-center p-4"
        >
          <div className="bg-[#F8F6F1] border border-[#DDD7CA] rounded-md max-w-md w-full p-6 space-y-4 text-sm text-[#1B1A17]">
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-serif text-xl font-semibold">Cài Bếp Thực Dưỡng về màn hình chính</h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Đóng hướng dẫn"
                className="p-1 text-[#57534A] hover:text-[#1B1A17] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="list-decimal list-inside space-y-2 text-[#4A463E] text-xs leading-relaxed">
                <li>
                  Chạm biểu tượng{' '}
                  <span className="inline-flex items-center gap-1 font-medium text-[#1B1A17]">
                    <Share className="w-3.5 h-3.5" /> Chia sẻ (Share)
                  </span>{' '}
                  trên thanh công cụ Safari.
                </li>
                <li>Chọn mục &ldquo;Thêm vào Màn hình chính&rdquo; (Add to Home Screen).</li>
                <li>Nhấn &ldquo;Thêm&rdquo; để tra cứu công thức và thực phẩm nhanh ngay cả khi mất mạng.</li>
              </ol>
            ) : (
              <p className="text-xs text-[#4A463E] leading-relaxed">
                Mở menu trình duyệt (biểu tượng ba chấm góc trên) và chọn <strong>&ldquo;Cài đặt ứng dụng&rdquo;</strong>{' '}
                hoặc <strong>&ldquo;Thêm vào màn hình chính&rdquo;</strong> để sử dụng Bếp Thực Dưỡng ở chế độ toàn màn
                hình và lưu đệm công thức khi ngoại tuyến.
              </p>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 text-xs font-medium bg-[#1B4D3E] text-white rounded-md cursor-pointer"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const [online, setOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (online) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print bg-[#FDF7EC] border-b border-[#DFC48C] px-6 py-2 text-xs text-[#6B3F0E]"
    >
      <div className="max-w-7xl mx-auto flex items-center gap-2">
        <WifiOff className="w-3.5 h-3.5 shrink-0 text-[#8A4F12]" aria-hidden="true" />
        <span>
          Đang ngoại tuyến — bạn vẫn có thể đọc các công thức, thực phẩm và bài viết đã lưu đệm trên thiết bị.
        </span>
      </div>
    </div>
  );
}
