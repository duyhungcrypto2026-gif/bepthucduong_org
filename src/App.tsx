import { useCallback, useEffect, useState } from 'react';
import { SiteFooter, TopBar } from './components/EditorialParts';
import { OfflineIndicator } from './components/PwaControls';
import { api } from './lib/api';
import { AdminPage } from './pages/AdminPage';
import { ArchivePage, MasterDetailPage } from './pages/ArchivePage';
import { ArticleDetailPage, ConditionsPage } from './pages/ConditionsArticlesPage';
import { GuidePreviewPage, GuidesLibraryPage } from './pages/GuidesLibraryPage';
import { HomePage } from './pages/HomePage';
import { FoodDetailPage, LibraryPage } from './pages/LibraryPage';
import { RecipeDetailPage, RecipesPage } from './pages/RecipesPage';
import { NotFoundPage, StaticTrustPage } from './pages/StaticTrustPages';
import { SearchPage, ToolsPage } from './pages/ToolsAndSearchPage';

function normalizePath(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() => normalizePath(window.location.pathname));

  const navigate = useCallback((nextPath: string) => {
    const hashIdx = nextPath.indexOf('#');
    const rawPath = hashIdx >= 0 ? nextPath.slice(0, hashIdx) : nextPath;
    const hash = hashIdx >= 0 ? nextPath.slice(hashIdx) : '';
    const cleanPath = normalizePath(rawPath);
    const fullTarget = `${cleanPath}${hash}`;

    if (fullTarget !== `${normalizePath(window.location.pathname)}${window.location.hash}`) {
      window.history.pushState({}, '', fullTarget);
    }
    setCurrentPath(cleanPath);

    if (hash) {
      const targetId = decodeURIComponent(hash.slice(1));
      window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Synchronize document title, meta description, robots noindex, and JSON-LD per route
  useEffect(() => {
    let active = true;
    api
      .getSeo(currentPath)
      .then(({ meta, jsonLd }) => {
        if (!active) return;
        document.title = meta.title;

        const descEl = document.querySelector('meta[name="description"]');
        if (descEl) descEl.setAttribute('content', meta.description);

        let robotsEl = document.querySelector('meta[name="robots"]');
        if (meta.noindex) {
          if (!robotsEl) {
            robotsEl = document.createElement('meta');
            robotsEl.setAttribute('name', 'robots');
            document.head.appendChild(robotsEl);
          }
          robotsEl.setAttribute('content', 'noindex, nofollow');
        } else if (robotsEl) {
          robotsEl.remove();
        }

        document.querySelectorAll('script[data-btd-jsonld="true"]').forEach((n) => n.remove());
        for (const schema of jsonLd) {
          const script = document.createElement('script');
          script.type = 'application/ld+json';
          script.dataset.btdJsonld = 'true';
          script.textContent = JSON.stringify(schema);
          document.head.appendChild(script);
        }
      })
      .catch(() => {
        // Keep existing head tags if SEO fetch fails
      });

    return () => {
      active = false;
    };
  }, [currentPath]);

  const renderPage = () => {
    if (currentPath === '/') return <HomePage onNavigate={navigate} />;
    if (currentPath === '/thu-vien') return <LibraryPage onNavigate={navigate} />;
    if (currentPath.startsWith('/thuc-pham/')) {
      return <FoodDetailPage slug={currentPath.slice('/thuc-pham/'.length)} kind="food" onNavigate={navigate} />;
    }
    if (currentPath.startsWith('/duoc-thao/')) {
      return <FoodDetailPage slug={currentPath.slice('/duoc-thao/'.length)} kind="herb" onNavigate={navigate} />;
    }
    if (currentPath === '/cong-thuc') return <RecipesPage onNavigate={navigate} />;
    if (currentPath.startsWith('/cong-thuc/')) {
      return <RecipeDetailPage slug={currentPath.slice('/cong-thuc/'.length)} onNavigate={navigate} />;
    }
    if (currentPath === '/y-van-co') return <ArchivePage onNavigate={navigate} />;
    if (currentPath.startsWith('/danh-y/')) {
      return <MasterDetailPage slug={currentPath.slice('/danh-y/'.length)} onNavigate={navigate} />;
    }
    if (currentPath === '/phong-benh') return <ConditionsPage onNavigate={navigate} />;
    if (currentPath.startsWith('/bai-viet/')) {
      return <ArticleDetailPage slug={currentPath.slice('/bai-viet/'.length)} onNavigate={navigate} />;
    }
    if (currentPath === '/tai-lieu-mien-phi') return <GuidesLibraryPage onNavigate={navigate} />;
    if (currentPath.startsWith('/tai-lieu-mien-phi/')) {
      return <GuidePreviewPage slug={currentPath.slice('/tai-lieu-mien-phi/'.length)} onNavigate={navigate} />;
    }
    if (currentPath === '/cong-cu') return <ToolsPage onNavigate={navigate} />;
    if (currentPath === '/tim-kiem') return <SearchPage onNavigate={navigate} />;
    if (currentPath === '/admin') return <AdminPage onNavigate={navigate} />;

    const trustSlugs = [
      'gioi-thieu',
      'quy-trinh-bien-tap',
      'mien-tru-trach-nhiem',
      'chinh-sach-rieng-tu',
      'lien-he',
    ] as const;
    const trimmed = currentPath.slice(1);
    if ((trustSlugs as readonly string[]).includes(trimmed)) {
      return <StaticTrustPage slug={trimmed as (typeof trustSlugs)[number]} onNavigate={navigate} />;
    }

    return <NotFoundPage path={currentPath} onNavigate={navigate} />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6F1] text-[#1B1A17]">
      <TopBar currentPath={currentPath} onNavigate={navigate} />
      <OfflineIndicator />
      <main className="flex-1">{renderPage()}</main>
      <SiteFooter onNavigate={navigate} />
    </div>
  );
}
