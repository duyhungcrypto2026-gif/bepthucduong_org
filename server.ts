import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { Readable } from 'stream';
import { createServer as createViteServer } from 'vite';
import { MemoryCacheStore, MemoryRepository } from './adapters/memory/repository';
import { createGeminiDrafter } from './core/ai/geminiDrafter';
import { AdminAuthGuard } from './core/application/auth';
import { BepThucDuongService } from './core/application/service';
import { createApiApp } from './core/http/app';
import { injectSeoIntoHtml, type SeoPayload } from './core/http/seoHtml';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  const httpServer = http.createServer(app);

  // Single backend core shared with Cloudflare Worker (MemoryRepository in local/dev preview)
  const repo = new MemoryRepository();
  const cache = new MemoryCacheStore();
  const dailyLimit = Number(process.env.AI_DAILY_LIMIT || 20) || 20;
  const drafter = createGeminiDrafter(() => process.env.GEMINI_API_KEY);
  const service = new BepThucDuongService(repo, cache, dailyLimit, drafter);
  const auth = new AdminAuthGuard(() => process.env.ADMIN_TOKEN);
  const baseUrl = process.env.APP_URL || `http://localhost:${PORT}`;
  const honoApp = createApiApp({ service, auth, baseUrl });

  const forwardToHono: express.RequestHandler = async (req, res, next) => {
    try {
      const protocol = req.protocol || 'http';
      const host = req.get('host') || `localhost:${PORT}`;
      const fullUrl = `${protocol}://${host}${req.originalUrl}`;

      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (value === undefined) continue;
        if (Array.isArray(value)) {
          for (const v of value) headers.append(key, v);
        } else {
          headers.set(key, value);
        }
      }

      const method = req.method.toUpperCase();
      let body: Uint8Array | undefined;
      if (method !== 'GET' && method !== 'HEAD') {
        const chunks: Buffer[] = [];
        for await (const chunk of req) {
          chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
        }
        body = Buffer.concat(chunks);
      }

      const webRequest = new Request(fullUrl, {
        method,
        headers,
        body: body ? new Uint8Array(body) : undefined,
      });

      const webResponse = await honoApp.fetch(webRequest);
      res.status(webResponse.status);
      webResponse.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });

      if (webResponse.body) {
        const nodeStream = Readable.fromWeb(webResponse.body as unknown as import('stream/web').ReadableStream);
        nodeStream.pipe(res);
      } else {
        res.end();
      }
    } catch (err) {
      next(err);
    }
  };

  app.use('/api', forwardToHono);
  app.get('/sitemap.xml', forwardToHono);
  app.get('/robots.txt', forwardToHono);
  app.get('/llms.txt', forwardToHono);

  const loadSeoForPath = async (reqPath: string): Promise<SeoPayload | null> => {
    try {
      const seoRes = await honoApp.fetch(new Request(`${baseUrl}/api/seo?path=${encodeURIComponent(reqPath)}`));
      if (!seoRes.ok) return null;
      return (await seoRes.json()) as SeoPayload;
    } catch {
      return null;
    }
  };

  if (!isProduction) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    // Server-side SEO/JSON-LD injection even in dev mode so `curl` returns real JSON-LD per page
    app.use(async (req, res, next) => {
      const reqPath = new URL(req.originalUrl, 'http://localhost').pathname;
      if ((req.method !== 'GET' && req.method !== 'HEAD') || reqPath.includes('.')) {
        return next();
      }
      try {
        const templatePath = path.resolve(process.cwd(), 'index.html');
        let html = fs.readFileSync(templatePath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        const seo = await loadSeoForPath(reqPath);
        if (seo) {
          if (seo.meta.noindex) {
            res.setHeader('X-Robots-Tag', 'noindex, nofollow');
          }
          html = injectSeoIntoHtml(html, seo);
        }
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' });
        if (req.method === 'HEAD') {
          res.end();
        } else {
          res.end(html);
        }
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', async (req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexHtml)) {
        res.status(404).send('Build output not found. Run npm run build first.');
        return;
      }
      const reqPath = new URL(req.originalUrl, 'http://localhost').pathname;
      let html = fs.readFileSync(indexHtml, 'utf-8');
      const seo = await loadSeoForPath(reqPath);
      if (seo) {
        if (seo.meta.noindex) {
          res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        }
        html = injectSeoIntoHtml(html, seo);
      }
      res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).send(html);
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`[bepthucduong.org] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
