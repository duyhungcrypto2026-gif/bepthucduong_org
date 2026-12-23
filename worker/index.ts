import { D1Repository, KvCacheStore } from '../adapters/d1/repository';
import type { D1Database, KVNamespace, R2Bucket } from '../adapters/d1/types';
import { createGeminiDrafter } from '../core/ai/geminiDrafter';
import { AdminAuthGuard } from '../core/application/auth';
import { BepThucDuongService } from '../core/application/service';
import { createApiApp } from '../core/http/app';

export interface WorkerEnv {
  DB: D1Database;
  CACHE: KVNamespace;
  MEDIA: R2Bucket;
  ASSETS?: { fetch(request: Request): Promise<Response> };
  APP_URL?: string;
  ADMIN_TOKEN?: string;
  GEMINI_API_KEY?: string;
  AI_DAILY_LIMIT?: string;
}

function escapeHtmlAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildService(env: WorkerEnv) {
  const repo = new D1Repository(env.DB, env.MEDIA);
  const cache = new KvCacheStore(env.CACHE);
  const dailyLimit = Number(env.AI_DAILY_LIMIT || 20) || 20;
  const drafter = createGeminiDrafter(() => env.GEMINI_API_KEY);
  const service = new BepThucDuongService(repo, cache, dailyLimit, drafter);
  const auth = new AdminAuthGuard(() => env.ADMIN_TOKEN);
  return { repo, service, auth };
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const { service, auth } = buildService(env);
    const baseUrl = env.APP_URL || 'https://bepthucduong.org';

    // Handle API & SEO system routes via single Hono core
    if (
      url.pathname.startsWith('/api/') ||
      url.pathname === '/sitemap.xml' ||
      url.pathname === '/robots.txt' ||
      url.pathname === '/llms.txt'
    ) {
      const apiApp = createApiApp({ service, auth, baseUrl });
      return apiApp.fetch(request);
    }

    // Serve SPA static asset with D1-driven SEO/GEO metadata injection
    if (!env.ASSETS) {
      return new Response('Assets binding not configured', { status: 404 });
    }

    const assetResponse = await env.ASSETS.fetch(request);
    const contentType = assetResponse.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) {
      return assetResponse;
    }

    const apiApp = createApiApp({ service, auth, baseUrl });
    const seoRes = await apiApp.fetch(new Request(`${baseUrl}/api/seo?path=${encodeURIComponent(url.pathname)}`));
    const seoData = seoRes.ok
      ? ((await seoRes.json()) as {
          meta: { title: string; description: string; canonical_url: string; noindex: boolean };
          jsonLd: unknown[];
        })
      : null;

    if (!seoData) return assetResponse;

    const html = await assetResponse.text();
    const headAdditions = [
      `<link rel="canonical" href="${escapeHtmlAttr(seoData.meta.canonical_url)}" />`,
      seoData.meta.noindex ? '<meta name="robots" content="noindex, nofollow" />' : '',
      ...seoData.jsonLd.map(
        (schema) => `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`
      ),
    ]
      .filter(Boolean)
      .join('\n    ');

    const rewritten = html
      .replace(/<title>.*?<\/title>/s, `<title>${escapeHtmlAttr(seoData.meta.title)}</title>`)
      .replace(
        /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="description" content="${escapeHtmlAttr(seoData.meta.description)}" />`
      )
      .replace('</head>', `    ${headAdditions}\n  </head>`);

    const headers = new Headers(assetResponse.headers);
    if (seoData.meta.noindex) {
      headers.set('X-Robots-Tag', 'noindex, nofollow');
    }
    return new Response(rewritten, { status: assetResponse.status, headers });
  },

  async scheduled(_controller: unknown, env: WorkerEnv): Promise<void> {
    const { repo } = buildService(env);
    await repo.failStaleAiJobs(10);
  },
};
