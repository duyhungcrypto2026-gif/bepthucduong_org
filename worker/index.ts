import { D1Repository, KvCacheStore } from '../adapters/d1/repository';
import type { D1Database, KVNamespace, R2Bucket } from '../adapters/d1/types';
import { MemoryCacheStore, MemoryRepository } from '../adapters/memory/repository';
import { createGeminiDrafter } from '../core/ai/geminiDrafter';
import { AdminAuthGuard } from '../core/application/auth';
import { BepThucDuongService } from '../core/application/service';
import { createApiApp } from '../core/http/app';
import { injectSeoIntoHtml, type SeoPayload } from '../core/http/seoHtml';

export interface WorkerEnv {
  DB?: D1Database;
  CACHE?: KVNamespace;
  MEDIA?: R2Bucket;
  ASSETS?: { fetch(request: Request): Promise<Response> };
  APP_URL?: string;
  ADMIN_TOKEN?: string;
  GEMINI_API_KEY?: string;
  AI_DAILY_LIMIT?: string;
}

interface CfHtmlRewriterElement {
  setInnerContent(content: string): void;
  setAttribute(name: string, value: string): void;
  append(content: string, options?: { html?: boolean }): void;
}

interface CfHtmlRewriter {
  on(selector: string, handlers: { element?: (el: CfHtmlRewriterElement) => void }): CfHtmlRewriter;
  transform(response: Response): Response;
}

let fallbackRepo: MemoryRepository | null = null;
let fallbackCache: MemoryCacheStore | null = null;

function buildService(env: WorkerEnv) {
  const repo = env.DB
    ? new D1Repository(env.DB, env.MEDIA)
    : (fallbackRepo ??= new MemoryRepository());
  const cache = env.CACHE
    ? new KvCacheStore(env.CACHE)
    : (fallbackCache ??= new MemoryCacheStore());
  const dailyLimit = Number(env.AI_DAILY_LIMIT || 20) || 20;
  const drafter = createGeminiDrafter(() => env.GEMINI_API_KEY);
  const service = new BepThucDuongService(repo, cache, dailyLimit, drafter);
  const auth = new AdminAuthGuard(() => env.ADMIN_TOKEN);
  return { repo, service, auth };
}

export default {
  async fetch(
    request: Request,
    env: WorkerEnv,
    ctx?: { waitUntil(promise: Promise<unknown>): void }
  ): Promise<Response> {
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
      return apiApp.fetch(request, env, ctx as never);
    }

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
    const seoData = seoRes.ok ? ((await seoRes.json()) as SeoPayload) : null;
    if (!seoData) return assetResponse;

    const headers = new Headers(assetResponse.headers);
    if (seoData.meta.noindex) {
      headers.set('X-Robots-Tag', 'noindex, nofollow');
    }

    // Use native Cloudflare HTMLRewriter when running on Workers runtime
    const HtmlRewriterCtor = (globalThis as unknown as { HTMLRewriter?: new () => CfHtmlRewriter }).HTMLRewriter;
    if (typeof HtmlRewriterCtor === 'function') {
      const jsonLdHtml = seoData.jsonLd
        .map(
          (schema) =>
            `<script type="application/ld+json" data-btd-jsonld="true">${JSON.stringify(schema).replace(
              /</g,
              '\\u003c'
            )}</script>`
        )
        .join('');

      const rewriter = new HtmlRewriterCtor()
        .on('title', { element(el) { el.setInnerContent(seoData.meta.title); } })
        .on('meta[name="description"]', { element(el) { el.setAttribute('content', seoData.meta.description); } })
        .on('meta[property="og:title"]', { element(el) { el.setAttribute('content', seoData.meta.title); } })
        .on('meta[property="og:description"]', { element(el) { el.setAttribute('content', seoData.meta.description); } })
        .on('head', {
          element(el) {
            el.append(`<link rel="canonical" href="${seoData.meta.canonical_url.replace(/"/g, '&quot;')}" />`, { html: true });
            if (seoData.meta.noindex) {
              el.append('<meta name="robots" content="noindex, nofollow" />', { html: true });
            }
            if (jsonLdHtml) {
              el.append(jsonLdHtml, { html: true });
            }
          },
        });

      const baseResp = new Response(assetResponse.body, { status: assetResponse.status, headers });
      return rewriter.transform(baseResp);
    }

    const rewritten = injectSeoIntoHtml(await assetResponse.text(), seoData);
    return new Response(rewritten, { status: assetResponse.status, headers });
  },

  async scheduled(_controller: unknown, env: WorkerEnv): Promise<void> {
    const { repo } = buildService(env);
    await repo.failStaleAiJobs(10);
  },
};
