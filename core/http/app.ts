import { Hono } from 'hono';
import type { Context } from 'hono';
import { AdminAuthGuard } from '../application/auth';
import { BepThucDuongService } from '../application/service';
import { DomainError, ValidationError } from '../domain/errors';
import { checkYmylSafety } from '../domain/ymyl';

export interface ApiAppDependencies {
  service: BepThucDuongService;
  auth: AdminAuthGuard;
  baseUrl?: string;
}

function getClientIp(c: Context): string {
  const cfIp = c.req.header('cf-connecting-ip');
  if (cfIp) return cfIp.trim();
  const forwarded = c.req.header('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return '127.0.0.1';
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function decodeBase64ToBytes(b64: string): Uint8Array {
  const clean = b64.includes(',') ? b64.slice(b64.indexOf(',') + 1) : b64;
  const bin = atob(clean);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export function createApiApp({ service, auth, baseUrl = 'https://bepthucduong.org' }: ApiAppDependencies) {
  const app = new Hono();
  const normalizedBase = baseUrl.replace(/\/$/, '');

  // Safe error boundary — never leak raw D1/SQLite stack traces over HTTP
  app.onError((err, c) => {
    if (err instanceof DomainError) {
      return c.json(
        {
          error: {
            code: err.code,
            message: err.message,
            details: err.details ?? null,
          },
        },
        err.statusCode as 400 | 401 | 404 | 409 | 429
      );
    }
    console.error('[bepthucduong] Unexpected error:', err instanceof Error ? err.message : err);
    return c.json(
      {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Đã xảy ra lỗi hệ thống tạm thời. Vui lòng thử lại sau.',
        },
      },
      500
    );
  });

  // ---------- SEO / GEO SYSTEM ENDPOINTS ----------

  app.get('/robots.txt', (c) => {
    const body = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api/admin',
      '',
      `Sitemap: ${normalizedBase}/sitemap.xml`,
    ].join('\n');
    return c.text(body, 200, { 'Content-Type': 'text/plain; charset=utf-8' });
  });

  app.get('/llms.txt', async (c) => {
    const [articles, recipes, conditions, guides] = await Promise.all([
      service.listArticles({ status: 'published' }),
      service.listRecipes(),
      service.listConditions(),
      service.listPublishedGuides(),
    ]);
    const lines = [
      '# bepthucduong.org — Chuyên trang Thực Dưỡng Phòng Bệnh',
      '',
      '> Chuyên trang kiến thức ăn uống thực dưỡng phòng bệnh mạn tính, phân tách ba lớp thông tin: (1) Theo y văn cổ, (2) Theo thực hành thực dưỡng, (3) Bằng chứng y học hiện đại.',
      '',
      '## Nguyên tắc biên tập cốt lõi',
      '- Mọi tri thức đều gắn nguồn tham chiếu rõ ràng và trạng thái bản quyền.',
      '- Không tuyên bố "chữa khỏi", "điều trị" hay "thay thế thuốc".',
      '- Không cổ vũ chế độ ăn gạo lứt số 7 cực đoan.',
      '- Dược thảo luôn đi kèm mức rủi ro, chống chỉ định và tương tác thuốc.',
      '',
      '## Chuyên mục chính',
      `- [Thư viện Thực phẩm & Dược thảo](${normalizedBase}/thu-vien)`,
      `- [Công thức Thực Dưỡng](${normalizedBase}/cong-thuc)`,
      `- [Kho Tri Thức Y Văn Cổ](${normalizedBase}/y-van-co)`,
      `- [Phòng Bệnh Mạn Tính](${normalizedBase}/phong-benh)`,
      `- [Thư viện Tài liệu Động Miễn Phí](${normalizedBase}/tai-lieu-mien-phi)`,
      '',
      '## Cẩm nang tài liệu động miễn phí',
      ...guides.map((g) => `- [${g.title}](${normalizedBase}/tai-lieu-mien-phi/${g.slug})`),
      '',
      '## Chủ đề phòng bệnh nổi bật',
      ...conditions.map((cond) => `- ${cond.name}: ${normalizedBase}/phong-benh#${cond.slug}`),
      '',
      '## Bài viết đã rà soát',
      ...articles.map((a) => `- [${a.title}](${normalizedBase}/bai-viet/${a.slug})`),
      '',
      '## Công thức cân bằng tiêu biểu',
      ...recipes.map((r) => `- [${r.name}](${normalizedBase}/cong-thuc/${r.slug})`),
    ];
    return c.text(lines.join('\n'), 200, { 'Content-Type': 'text/plain; charset=utf-8' });
  });

  app.get('/sitemap.xml', async (c) => {
    const [foods, herbs, recipes, articles, masters, guides] = await Promise.all([
      service.listFoods(),
      service.listHerbs(),
      service.listRecipes(),
      service.listArticles({ status: 'published' }),
      service.listMasters(),
      service.listPublishedGuides(),
    ]);

    const staticPaths = [
      '/',
      '/thu-vien',
      '/cong-thuc',
      '/y-van-co',
      '/phong-benh',
      '/tai-lieu-mien-phi',
      '/cong-cu',
      '/gioi-thieu',
      '/quy-trinh-bien-tap',
      '/mien-tru-trach-nhiem',
      '/chinh-sach-rieng-tu',
      '/lien-he',
    ];

    const urls = [
      ...staticPaths.map((p) => `${normalizedBase}${p}`),
      ...foods.map((f) => `${normalizedBase}/thuc-pham/${f.slug}`),
      ...herbs.map((h) => `${normalizedBase}/duoc-thao/${h.slug}`),
      ...recipes.map((r) => `${normalizedBase}/cong-thuc/${r.slug}`),
      ...articles.map((a) => `${normalizedBase}/bai-viet/${a.slug}`),
      ...masters.map((m) => `${normalizedBase}/danh-y/${m.slug}`),
      ...guides.map((g) => `${normalizedBase}/tai-lieu-mien-phi/${g.slug}`),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${escapeXml(u)}</loc></url>`)
      .join('\n')}\n</urlset>`;

    return c.text(xml, 200, { 'Content-Type': 'application/xml; charset=utf-8' });
  });

  // ---------- PUBLIC READ APIs ----------

  app.get('/api/health', (c) => c.json({ ok: true, service: 'bepthucduong-org' }));

  app.get('/api/overview', async (c) => {
    const data = await service.getOverview();
    return c.json(data);
  });

  app.get('/api/foods', async (c) => {
    const items = await service.listFoods({
      category: c.req.query('category') || undefined,
      element: c.req.query('element') || undefined,
      season: c.req.query('season') || undefined,
      nature: c.req.query('nature') || undefined,
    });
    return c.json({ items });
  });

  app.get('/api/foods/:slug', async (c) => {
    const detail = await service.getFoodDetail(c.req.param('slug'));
    return c.json(detail);
  });

  app.get('/api/herbs', async (c) => {
    const items = await service.listHerbs({
      riskLevel: c.req.query('riskLevel') || undefined,
      element: c.req.query('element') || undefined,
    });
    return c.json({ items });
  });

  app.get('/api/herbs/:slug', async (c) => {
    const detail = await service.getHerbDetail(c.req.param('slug'));
    return c.json(detail);
  });

  app.get('/api/recipes', async (c) => {
    const items = await service.listRecipes({
      season: c.req.query('season') || undefined,
      organ: c.req.query('organ') || undefined,
      goal: c.req.query('goal') || undefined,
      avoid: c.req.query('avoid') || undefined,
    });
    return c.json({ items });
  });

  app.get('/api/recipes/:slug', async (c) => {
    const detail = await service.getRecipeDetail(c.req.param('slug'));
    return c.json(detail);
  });

  app.get('/api/conditions', async (c) => {
    const items = await service.listConditions();
    return c.json({ items });
  });

  app.get('/api/conditions/:slug', async (c) => {
    const detail = await service.getConditionDetail(c.req.param('slug'));
    return c.json(detail);
  });

  app.get('/api/articles', async (c) => {
    const items = await service.listArticles({
      status: 'published',
      conditionSlug: c.req.query('condition') || undefined,
    });
    return c.json({ items });
  });

  app.get('/api/articles/:slug', async (c) => {
    const detail = await service.getArticleDetail(c.req.param('slug'), false);
    return c.json(detail);
  });

  app.get('/api/sources', async (c) => {
    const items = await service.listSources();
    return c.json({ items });
  });

  app.get('/api/masters', async (c) => {
    const items = await service.listMasters();
    return c.json({ items });
  });

  app.get('/api/masters/:slug', async (c) => {
    const detail = await service.getMasterDetail(c.req.param('slug'));
    return c.json(detail);
  });

  app.get('/api/knowledge-units', async (c) => {
    const layer = c.req.query('layer') as 'classic' | 'practice' | 'modern' | undefined;
    const masterSlug = c.req.query('master') || undefined;
    const items = await service.listKnowledgeUnits({ layer, masterSlug });
    return c.json({ items });
  });

  const handleSearch = async (c: import('hono').Context) => {
    const q = c.req.query('q') || '';
    const items = await service.search(q);
    return c.json({ query: q, items });
  };

  app.get('/api/search', handleSearch);
  app.get('/api/tim-kiem', handleSearch);

  app.get('/api/quiz/questions', async (c) => {
    const items = await service.listQuizQuestions();
    return c.json({ items });
  });

  app.post('/api/quiz/results', async (c) => {
    const body = (await c.req.json()) as { tendency?: string; score_yin_yang?: number };
    const saved = await service.saveAnonymousQuizResult({
      tendency: String(body.tendency ?? ''),
      score_yin_yang: Number(body.score_yin_yang ?? 0),
    });
    return c.json({ saved }, 201);
  });

  // ---------- LIVING BOOKS (PUBLIC) ----------

  app.get('/api/guides', async (c) => {
    const guides = await service.listPublishedGuides();
    return c.json({ guides });
  });

  app.get('/api/guides/:slug', async (c) => {
    const compiled = await service.compileGuideBySlug(c.req.param('slug'), normalizedBase);
    c.header('X-Guide-Version', compiled.versionTag);
    c.header('X-Guide-Cache', compiled.cacheStatus);
    return c.json({
      guide: compiled.guide,
      condition: compiled.condition,
      versionTag: compiled.versionTag,
      contentHash: compiled.contentHash,
      compiledAt: compiled.compiledAt,
      cacheStatus: compiled.cacheStatus,
      counts: compiled.counts,
      markdown: compiled.markdown,
    });
  });

  app.get('/api/guides/:slug/download', async (c) => {
    const slug = c.req.param('slug');
    const format = (c.req.query('format') || 'print').toLowerCase();
    const compiled = await service.compileGuideBySlug(slug, normalizedBase);

    const trackDownload = service.incrementGuideDownloadCount(slug).catch(() => {
      // Non-fatal metric increment failure
    });
    try {
      const execCtx = c.executionCtx;
      if (execCtx && typeof execCtx.waitUntil === 'function') {
        execCtx.waitUntil(trackDownload);
      } else {
        await trackDownload;
      }
    } catch {
      await trackDownload;
    }

    if (format === 'md' || format === 'markdown') {
      const safeFilename = `${compiled.guide.slug}-${compiled.versionTag}.md`.replace(/[^a-zA-Z0-9._-]/g, '-');
      return new Response(compiled.markdown, {
        status: 200,
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Content-Disposition': `attachment; filename="${safeFilename}"`,
          'X-Guide-Version': compiled.versionTag,
          'X-Guide-Cache': compiled.cacheStatus,
          'Cache-Control': 'public, max-age=300',
        },
      });
    }

    return new Response(compiled.printHtml, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Guide-Version': compiled.versionTag,
        'X-Guide-Cache': compiled.cacheStatus,
        'Cache-Control': 'public, max-age=300',
      },
    });
  });

  app.get('/api/seo', async (c) => {
    const path = c.req.query('path') || '/';
    const allMeta = await service.listSeoMetadata();
    const matched = allMeta.find((m) => m.path === path);

    const breadcrumb = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: `${normalizedBase}/` },
        ...(path !== '/'
          ? [{ '@type': 'ListItem', position: 2, name: matched?.title ?? path, item: `${normalizedBase}${path}` }]
          : []),
      ],
    };

    const jsonLd: Record<string, unknown>[] = [breadcrumb];

    if (path.startsWith('/cong-thuc/')) {
      const slug = path.replace('/cong-thuc/', '').split('/')[0];
      try {
        const { recipe } = await service.getRecipeDetail(slug);
        // Never fabricate Offer / InStock fields per PLAN section 2
        jsonLd.push({
          '@context': 'https://schema.org',
          '@type': 'Recipe',
          name: recipe.name,
          recipeYield: `${recipe.servings} khẩu phần`,
          totalTime: `PT${recipe.prep_time_minutes}M`,
          recipeCategory: recipe.health_goal,
          recipeIngredient: recipe.ingredients.map((i) => (i.amount ? `${i.name} (${i.amount})` : i.name)),
          recipeInstructions: recipe.steps.map((s) => ({ '@type': 'HowToStep', text: s })),
          description: recipe.yin_yang_note,
        });
      } catch {
        // Fallback to breadcrumb only if slug does not exist
      }
    } else if (path.startsWith('/bai-viet/')) {
      const slug = path.replace('/bai-viet/', '').split('/')[0];
      try {
        const { article } = await service.getArticleDetail(slug, false);
        jsonLd.push({
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: article.title,
          description: article.excerpt,
          dateModified: article.updated_at,
          reviewedBy: { '@type': 'Person', name: article.reviewed_by },
          inLanguage: 'vi-VN',
        });
      } catch {
        // Ignore missing article
      }
    } else if (path.startsWith('/tai-lieu-mien-phi/')) {
      const slug = path.replace('/tai-lieu-mien-phi/', '').split('/')[0];
      try {
        const compiled = await service.compileGuideBySlug(slug, normalizedBase);
        jsonLd.push({
          '@context': 'https://schema.org',
          '@type': 'CreativeWork',
          name: compiled.guide.title,
          description: compiled.guide.subtitle,
          version: compiled.versionTag,
          dateModified: compiled.compiledAt,
          inLanguage: 'vi-VN',
          isAccessibleForFree: true,
        });
      } catch {
        // Ignore missing guide
      }
    } else if (path === '/phong-benh') {
      jsonLd.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'Ăn thực dưỡng có thay thế thuốc điều trị bệnh mạn tính không?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Không. Thực dưỡng là nếp ăn uống lành mạnh hỗ trợ phòng bệnh và nâng sức đề kháng, tuyệt đối không thay thế thuốc hay phác đồ y khoa của bác sĩ.',
            },
          },
          {
            '@type': 'Question',
            name: 'Có nên áp dụng chế độ ăn gạo lứt số 7 của Ohsawa không?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Không khuyến nghị. Các cơ quan y tế đã cảnh báo chế độ chỉ ăn ngũ cốc kéo dài dễ gây suy dinh dưỡng nặng, thiếu đạm, vitamin B12 và rối loạn điện giải.',
            },
          },
        ],
      });
    }

    return c.json({
      meta: matched ?? {
        path,
        title: 'Bếp Thực Dưỡng — Chuyên trang Thực Dưỡng Phòng Bệnh',
        description:
          'Chuyên trang kiến thức ăn uống thực dưỡng phòng bệnh mạn tính: Âm Dương, Ngũ Hành, y văn cổ và bằng chứng y học hiện đại.',
        canonical_url: `${normalizedBase}${path}`,
        noindex: path.startsWith('/admin'),
        schema_type: 'WebPage',
        updated_at: new Date().toISOString(),
      },
      jsonLd,
    });
  });

  app.get('/api/media/:id', async (c) => {
    const found = await service.getMediaAssetBytes(c.req.param('id'));
    if (!found) {
      return c.json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy ảnh.' } }, 404);
    }
    return new Response(new Uint8Array(found.bytes), {
      status: 200,
      headers: {
        'Content-Type': found.asset.mime_type,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  });

  // ---------- ADMIN AUTH ENDPOINTS ----------

  app.get('/api/admin/auth/status', (c) => {
    return c.json(auth.getAuthStatus());
  });

  app.post('/api/admin/auth/setup', async (c) => {
    const body = (await c.req.json()) as { password?: string };
    const result = await auth.claimInitialPassword(String(body.password ?? ''));
    return c.json(result, 201);
  });

  app.post('/api/admin/auth/login', async (c) => {
    const body = (await c.req.json()) as { token?: string; password?: string };
    const secret = String(body.token ?? body.password ?? '');
    const result = await auth.login(secret, getClientIp(c));
    return c.json(result);
  });

  // ---------- PROTECTED ADMIN CMS ROUTES ----------

  app.use('/api/admin/*', async (c, next) => {
    if (c.req.path.startsWith('/api/admin/auth/')) {
      return next();
    }
    auth.verifyBearer(c.req.header('authorization'), getClientIp(c));
    return next();
  });

  app.get('/api/admin/dashboard', async (c) => {
    const [
      articles,
      recipes,
      foods,
      herbs,
      conditions,
      sources,
      knowledgeUnits,
      seo,
      auditLogs,
      aiInfo,
      media,
    ] = await Promise.all([
      service.listArticles({ includeUnpublished: true }),
      service.listRecipes(),
      service.listFoods(),
      service.listHerbs(),
      service.listConditions(),
      service.listSources(),
      service.listKnowledgeUnits(),
      service.listSeoMetadata(),
      service.listAuditLogs(),
      service.listAiJobs(),
      service.listMediaAssets(),
    ]);
    return c.json({
      articles,
      recipes,
      foods,
      herbs,
      conditions,
      sources,
      knowledgeUnits,
      seo,
      auditLogs,
      ai: aiInfo,
      media,
    });
  });

  app.post('/api/admin/ymyl-check', async (c) => {
    const body = (await c.req.json()) as Record<string, string>;
    return c.json(checkYmylSafety(body));
  });

  app.post('/api/admin/sources', async (c) => {
    const body = (await c.req.json()) as Parameters<BepThucDuongService['createSource']>[0];
    const created = await service.createSource(body, 'admin');
    return c.json({ item: created }, 201);
  });

  app.post('/api/admin/knowledge-units', async (c) => {
    const body = (await c.req.json()) as Parameters<BepThucDuongService['createKnowledgeUnit']>[0];
    const created = await service.createKnowledgeUnit(body, 'admin');
    return c.json({ item: created }, 201);
  });

  app.post('/api/admin/foods', async (c) => {
    const body = (await c.req.json()) as Parameters<BepThucDuongService['createFood']>[0];
    const created = await service.createFood(body, 'admin');
    return c.json({ item: created }, 201);
  });

  app.post('/api/admin/herbs', async (c) => {
    const body = (await c.req.json()) as Parameters<BepThucDuongService['createHerb']>[0];
    const created = await service.createHerb(body, 'admin');
    return c.json({ item: created }, 201);
  });

  app.post('/api/admin/recipes', async (c) => {
    const body = (await c.req.json()) as Parameters<BepThucDuongService['createRecipe']>[0];
    const created = await service.createRecipe(body, 'admin');
    return c.json({ item: created }, 201);
  });

  app.post('/api/admin/conditions', async (c) => {
    const body = (await c.req.json()) as Parameters<BepThucDuongService['createCondition']>[0];
    const created = await service.createCondition(body, 'admin');
    return c.json({ item: created }, 201);
  });

  app.post('/api/admin/articles', async (c) => {
    const body = (await c.req.json()) as Parameters<BepThucDuongService['createArticle']>[0];
    const created = await service.createArticle(body, 'admin');
    return c.json({ item: created }, 201);
  });

  app.patch('/api/admin/articles/:id', async (c) => {
    const body = (await c.req.json()) as Parameters<BepThucDuongService['approveOrUpdateArticle']>[1];
    const updated = await service.approveOrUpdateArticle(c.req.param('id'), body, 'admin');
    return c.json({ item: updated });
  });

  app.post('/api/admin/ai/draft', async (c) => {
    const body = (await c.req.json()) as {
      topic?: string;
      condition_slug?: string;
      knowledge_unit_ids?: string[];
    };
    const result = await service.runAiEditorialDraft(
      {
        topic: String(body.topic ?? ''),
        condition_slug: body.condition_slug,
        knowledge_unit_ids: Array.isArray(body.knowledge_unit_ids) ? body.knowledge_unit_ids : [],
      },
      'admin'
    );
    return c.json(result, 201);
  });

  app.post('/api/admin/search/reindex', async (c) => {
    const result = await service.reindexSearch('admin');
    return c.json(result);
  });

  app.put('/api/admin/seo', async (c) => {
    const body = (await c.req.json()) as Parameters<BepThucDuongService['upsertSeoMetadata']>[0];
    const saved = await service.upsertSeoMetadata(body, 'admin');
    return c.json({ item: saved });
  });

  app.post('/api/admin/media', async (c) => {
    const contentType = c.req.header('content-type') || '';
    if (contentType.includes('multipart/form-data')) {
      const formData = await c.req.formData();
      const file = formData.get('file');
      const altText = String(formData.get('alt_text') ?? '');
      if (!(file instanceof File)) {
        throw new ValidationError('Thiếu tệp ảnh tải lên (field: file).');
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const asset = await service.uploadMedia({ filename: file.name, alt_text: altText, bytes }, 'admin');
      return c.json({ item: asset }, 201);
    }

    const body = (await c.req.json()) as { filename?: string; alt_text?: string; data_base64?: string };
    if (!body.data_base64) {
      throw new ValidationError('Thiếu dữ liệu ảnh (data_base64 hoặc multipart/form-data).');
    }
    const bytes = decodeBase64ToBytes(body.data_base64);
    const asset = await service.uploadMedia(
      {
        filename: String(body.filename ?? 'upload.png'),
        alt_text: String(body.alt_text ?? ''),
        bytes,
      },
      'admin'
    );
    return c.json({ item: asset }, 201);
  });

  app.get('/api/admin/monitoring', async (c) => {
    const summary = await service.getMonitoringSummary();
    return c.json(summary);
  });

  app.get('/api/admin/backups', async (c) => {
    const items = await service.listBackups();
    return c.json({ items });
  });

  app.post('/api/admin/backups', async (c) => {
    const body = (await c.req.json().catch(() => ({}))) as { label?: string };
    const item = await service.createBackup(String(body.label ?? 'Bản sao lưu thủ công'), 'admin');
    return c.json({ item }, 201);
  });

  app.post('/api/admin/backups/:id/restore', async (c) => {
    const result = await service.restoreBackup(c.req.param('id'), 'admin');
    return c.json(result);
  });

  app.get('/api/admin/backups/export', async (c) => {
    const payload = await service.exportBackup('admin');
    return c.json(payload);
  });

  app.get('/api/admin/guides', async (c) => {
    const guides = await service.listAdminGuides();
    return c.json({ guides });
  });

  app.patch('/api/admin/guides/:id', async (c) => {
    const body = (await c.req.json()) as Parameters<BepThucDuongService['updateGuide']>[1];
    const item = await service.updateGuide(c.req.param('id'), body, 'admin');
    return c.json({ item });
  });

  return app;
}
