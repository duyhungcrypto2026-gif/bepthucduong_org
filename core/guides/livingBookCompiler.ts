import { DEFAULT_LIVING_GUIDE_DISCLAIMER } from '../data/livingGuidesSeed';
import type {
  Article,
  CacheStore,
  CompiledGuideResult,
  Condition,
  Food,
  Guide,
  KnowledgeUnit,
  Recipe,
  Repository,
  Source,
} from '../domain/types';
import { toAsciiFold } from '../domain/ymyl';

const GUIDE_CACHE_TTL_SECONDS = 60 * 60 * 24; // 24 giờ

export function escapeHtml(input: string | number | null | undefined): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function formatVersionTag(contentHash: string, nowIso: string): string {
  const datePart = nowIso.slice(0, 10).replace(/-/g, '.');
  return `v${datePart}-${contentHash.slice(0, 6)}`;
}

function formatLicenceLabel(status: Source['licence_status']): string {
  switch (status) {
    case 'public_domain':
      return 'Phạm vi công cộng';
    case 'licensed':
      return 'Tài liệu mở / có giấy phép';
    case 'copyrighted':
      return 'Bản quyền — chỉ tóm lược/diễn giải có ghi nguồn';
    default:
      return 'Đang rà soát bản quyền';
  }
}

interface CachedCompiledPayload {
  versionTag: string;
  contentHash: string;
  compiledAt: string;
  counts: CompiledGuideResult['counts'];
  markdown: string;
  printHtml: string;
}

function selectGuideArticles(guide: Guide, allPublishedArticles: Article[]): Article[] {
  const maxArticles = Math.max(1, Math.min(50, guide.rules.max_articles ?? 20));
  const publishedOnly = allPublishedArticles.filter((a) => a.status === 'published');

  const conditionSlug = guide.condition_slug.trim();
  const matched =
    guide.rules.include_articles_by_condition !== false && conditionSlug
      ? publishedOnly.filter((a) => a.condition_slug === conditionSlug)
      : publishedOnly;

  // Nếu condition_slug hiện chưa có bài published trùng khớp tuyệt đối, vẫn không tự bịa hoặc kéo bài draft/review
  return matched
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at) || a.slug.localeCompare(b.slug))
    .slice(0, maxArticles);
}

function selectGuideFoods(guide: Guide, allFoods: Food[]): Food[] {
  const wantedCats = (guide.rules.include_foods_categories ?? []).map((c) => toAsciiFold(c)).filter(Boolean);
  if (!wantedCats.length) return allFoods.slice(0, 12);

  return allFoods
    .filter((f) => {
      const catFold = toAsciiFold(f.category);
      return wantedCats.some((wanted) => catFold === wanted || catFold.includes(wanted) || wanted.includes(catFold));
    })
    .sort((a, b) => a.slug.localeCompare(b.slug))
    .slice(0, 18);
}

function selectGuideRecipes(guide: Guide, allRecipes: Recipe[], condition: Condition | null): Recipe[] {
  const maxRecipes = Math.max(1, Math.min(40, guide.rules.max_recipes ?? 25));
  const slugSet = new Set(guide.rules.include_recipe_slugs ?? []);
  const bySlug = allRecipes.filter((r) => slugSet.has(r.slug));

  // Bổ sung thêm công thức có mục tiêu phù hợp chủ đề nếu danh sách slug chỉ định còn ít
  const selectedIds = new Set(bySlug.map((r) => r.id));
  const keywordTokens = toAsciiFold(`${guide.title} ${condition?.name ?? ''}`)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 4);

  const extra = allRecipes.filter((r) => {
    if (selectedIds.has(r.id)) return false;
    const hay = toAsciiFold(`${r.name} ${r.health_goal} ${r.modern_evidence_note}`);
    return keywordTokens.some((tok) => hay.includes(tok));
  });

  return [...bySlug, ...extra].slice(0, maxRecipes);
}

function selectGuideKnowledgeUnits(
  guide: Guide,
  allUnits: KnowledgeUnit[],
  condition: Condition | null
): KnowledgeUnit[] {
  const tokens = toAsciiFold(`${guide.title} ${guide.subtitle} ${condition?.name ?? ''}`)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 4);

  const matched = allUnits.filter((ku) => {
    const hay = toAsciiFold(`${ku.title} ${ku.summary}`);
    return tokens.some((tok) => hay.includes(tok));
  });

  return (matched.length ? matched : allUnits).slice(0, 8);
}

function collectReferencedSources(
  allSources: Source[],
  condition: Condition | null,
  articles: Article[],
  recipes: Recipe[],
  foods: Food[],
  knowledgeUnits: KnowledgeUnit[]
): Source[] {
  const ids = new Set<string>();
  if (condition?.source_id) ids.add(condition.source_id);
  for (const a of articles) {
    for (const sid of a.source_ids) ids.add(sid);
  }
  for (const r of recipes) if (r.source_id) ids.add(r.source_id);
  for (const f of foods) if (f.source_id) ids.add(f.source_id);
  for (const ku of knowledgeUnits) if (ku.source_id) ids.add(ku.source_id);

  return allSources.filter((s) => ids.has(s.id)).sort((a, b) => a.id.localeCompare(b.id));
}

function buildMarkdown(params: {
  guide: Guide;
  versionTag: string;
  compiledAt: string;
  baseUrl: string;
  condition: Condition | null;
  articles: Article[];
  recipes: Recipe[];
  foods: Food[];
  knowledgeUnits: KnowledgeUnit[];
  sources: Source[];
}): string {
  const { guide, versionTag, compiledAt, baseUrl, condition, articles, recipes, foods, knowledgeUnits, sources } =
    params;
  const disclaimer = guide.disclaimer || DEFAULT_LIVING_GUIDE_DISCLAIMER;
  const lines: string[] = [
    `# ${guide.title}`,
    '',
    `> ${guide.subtitle}`,
    '',
    `- **Phiên bản tài liệu động:** \`${versionTag}\``,
    `- **Cập nhật tự động lúc:** ${compiledAt}`,
    `- **Rà soát chuyên môn:** ${guide.reviewed_by} (${guide.reviewed_at})`,
    `- **Nguồn chính thức:** ${baseUrl}/tai-lieu-mien-phi/${guide.slug}`,
    '',
    '## Lưu ý an toàn YMYL & Đối tượng cần thận trọng',
    '',
    `**Ai cần thận trọng / tránh áp dụng máy móc:** ${guide.who_should_avoid}`,
    '',
    `**Khuyến cáo bắt buộc:** ${disclaimer}`,
    '',
    '---',
    '',
    '## 1. Giới thiệu & Định hướng áp dụng',
    '',
    `**Đối tượng phù hợp:** ${guide.audience}`,
    '',
    guide.intro_markdown,
    '',
  ];

  if (guide.kitchen_checklist.length > 0) {
    lines.push('## 2. Danh sách kiểm nhanh trong căn bếp', '');
    for (const item of guide.kitchen_checklist) {
      lines.push(`- [ ] ${item}`);
    }
    lines.push('');
  }

  if (condition) {
    lines.push(`## 3. Khung phòng bệnh 3 lớp: ${condition.name}`, '');
    lines.push(condition.summary, '');
    lines.push(`- **Lớp 01 — Theo y văn cổ:** ${condition.classic_view}`);
    lines.push(`- **Lớp 02 — Thực hành thực dưỡng:** ${condition.practice_view}`);
    lines.push(`- **Lớp 03 — Bằng chứng y học hiện đại:** ${condition.evidence_summary}`);
    lines.push(`- **Nguyên tắc bữa ăn:** ${condition.diet_principles}`);
    lines.push(`- **Dấu hiệu cần đi khám ngay (Red Flags):** ${condition.red_flags}`);
    lines.push('');
  }

  if (articles.length > 0) {
    lines.push(`## 4. Bài viết chuyên sâu đã xuất bản (${articles.length})`, '');
    for (const art of articles) {
      lines.push(`### ${art.title}`, '');
      lines.push(`*${art.excerpt}*`, '');
      lines.push(`**Y văn cổ:** ${art.classic_section}`, '');
      lines.push(`**Thực hành thực dưỡng:** ${art.practice_section}`, '');
      lines.push(`**Bằng chứng y học hiện đại:** ${art.modern_section}`, '');
      lines.push(`**Dấu hiệu cần đi khám ngay:** ${art.red_flags}`, '');
      lines.push(`*Đọc bản web:* ${baseUrl}/bai-viet/${art.slug}`, '');
    }
  }

  if (recipes.length > 0) {
    lines.push(`## 5. Công thức thực dưỡng gợi ý (${recipes.length})`, '');
    for (const rec of recipes) {
      lines.push(`### ${rec.name}`, '');
      lines.push(
        `- **Khẩu phần:** ${rec.servings} người · **Thời gian:** ${rec.prep_time_minutes} phút · **Mùa:** ${rec.season} · **Cách nấu:** ${rec.cooking_method}`
      );
      lines.push(`- **Mục tiêu:** ${rec.health_goal}`);
      lines.push(`- **Cân bằng Âm Dương / Ngũ Hành:** ${rec.yin_yang_note} (${rec.five_element_balance})`);
      lines.push(`- **Lưu ý đối tượng cần tránh:** ${rec.who_should_avoid}`);
      if (rec.ingredients.length > 0) {
        lines.push('', '**Nguyên liệu:**');
        for (const ing of rec.ingredients) {
          const detail = [ing.name, ing.amount ? `(${ing.amount})` : '', ing.role ? `— ${ing.role}` : '']
            .filter(Boolean)
            .join(' ');
          lines.push(`- ${detail}`);
        }
      }
      if (rec.steps.length > 0) {
        lines.push('', '**Cách nấu:**');
        rec.steps.forEach((step, idx) => {
          lines.push(`${idx + 1}. ${step}`);
        });
      }
      lines.push('', `*Đối chiếu hiện đại:* ${rec.modern_evidence_note}`, '');
    }
  }

  if (foods.length > 0) {
    lines.push(`## 6. Bảng thực phẩm nền liên quan (${foods.length})`, '');
    lines.push('| Thực phẩm | Nhóm | Tính vị | Ngũ Hành | Lưu ý an toàn |');
    lines.push('|---|---|---|---|---|');
    for (const f of foods) {
      const safeName = f.name.replace(/\|/g, '/');
      const safeCautions = f.cautions.replace(/\|/g, '/');
      lines.push(`| ${safeName} | ${f.category} | ${f.nature} (${f.flavors}) | ${f.five_element} | ${safeCautions} |`);
    }
    lines.push('');
  }

  if (knowledgeUnits.length > 0) {
    lines.push(`## 7. Tri thức cốt lõi trích yếu (${knowledgeUnits.length})`, '');
    for (const ku of knowledgeUnits) {
      lines.push(`- **[${ku.layer.toUpperCase()}] ${ku.title}:** ${ku.summary} *(${ku.location || 'Tài liệu đối chiếu'})*`);
    }
    lines.push('');
  }

  if (sources.length > 0) {
    lines.push(`## 8. Nguồn tham chiếu & Minh bạch bản quyền (${sources.length})`, '');
    sources.forEach((src, i) => {
      lines.push(
        `${i + 1}. **${src.title}** — ${src.author} (${src.year}). *${formatLicenceLabel(src.licence_status)}.*`
      );
    });
    lines.push('');
  }

  lines.push(
    '---',
    '',
    `Bản tài liệu động này được tổng hợp tự động tại ${baseUrl}/tai-lieu-mien-phi/${guide.slug}.`,
    `Khám phá thêm bộ công cụ trắc nghiệm thể trạng tại ${baseUrl}/cong-cu và kho công thức tại ${baseUrl}/cong-thuc.`
  );

  return lines.join('\n');
}

function buildPrintHtml(params: {
  guide: Guide;
  versionTag: string;
  compiledAt: string;
  baseUrl: string;
  condition: Condition | null;
  articles: Article[];
  recipes: Recipe[];
  foods: Food[];
  knowledgeUnits: KnowledgeUnit[];
  sources: Source[];
}): string {
  const { guide, versionTag, compiledAt, baseUrl, condition, articles, recipes, foods, knowledgeUnits, sources } =
    params;
  const disclaimer = guide.disclaimer || DEFAULT_LIVING_GUIDE_DISCLAIMER;

  const checklistHtml = guide.kitchen_checklist.length
    ? `<section class="section">
        <h2>2. Danh sách kiểm nhanh trong căn bếp</h2>
        <ul class="checklist">
          ${guide.kitchen_checklist.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
        </ul>
      </section>`
    : '';

  const conditionHtml = condition
    ? `<section class="section">
        <h2>3. Khung phòng bệnh 3 lớp: ${escapeHtml(condition.name)}</h2>
        <p>${escapeHtml(condition.summary)}</p>
        <div class="layers">
          <div class="layer-card">
            <div class="kicker">Lớp 01 · Theo y văn cổ</div>
            <p>${escapeHtml(condition.classic_view)}</p>
          </div>
          <div class="layer-card">
            <div class="kicker">Lớp 02 · Thực hành thực dưỡng</div>
            <p>${escapeHtml(condition.practice_view)}</p>
          </div>
          <div class="layer-card layer-modern">
            <div class="kicker">Lớp 03 · Bằng chứng y học hiện đại</div>
            <p>${escapeHtml(condition.evidence_summary)}</p>
          </div>
        </div>
        <p class="diet-note"><strong>Nguyên tắc bữa ăn:</strong> ${escapeHtml(condition.diet_principles)}</p>
        <div class="red-flag-box">
          <strong>Dấu hiệu cần đi khám bác sĩ ngay:</strong> ${escapeHtml(condition.red_flags)}
        </div>
      </section>`
    : '';

  const articlesHtml = articles.length
    ? `<section class="section">
        <h2>4. Bài viết chuyên sâu đã xuất bản (${articles.length})</h2>
        ${articles
          .map(
            (art) => `<article class="entry-block">
              <h3>${escapeHtml(art.title)}</h3>
              <p class="lead">${escapeHtml(art.excerpt)}</p>
              <p><strong>Y văn cổ:</strong> ${escapeHtml(art.classic_section)}</p>
              <p><strong>Thực hành thực dưỡng:</strong> ${escapeHtml(art.practice_section)}</p>
              <p><strong>Y học hiện đại:</strong> ${escapeHtml(art.modern_section)}</p>
              <div class="red-flag-box">
                <strong>Dấu hiệu cần đi khám ngay:</strong> ${escapeHtml(art.red_flags)}
              </div>
            </article>`
          )
          .join('')}
      </section>`
    : '';

  const recipesHtml = recipes.length
    ? `<section class="section">
        <h2>5. Công thức thực dưỡng gợi ý (${recipes.length})</h2>
        ${recipes
          .map(
            (rec) => `<article class="entry-block">
              <h3>${escapeHtml(rec.name)}</h3>
              <p class="meta">Khẩu phần: ${escapeHtml(rec.servings)} · Thời gian: ${escapeHtml(rec.prep_time_minutes)} phút · Mùa: ${escapeHtml(rec.season)} · Cách nấu: ${escapeHtml(rec.cooking_method)}</p>
              <p><strong>Mục tiêu:</strong> ${escapeHtml(rec.health_goal)} — ${escapeHtml(rec.yin_yang_note)}</p>
              <div class="two-col">
                <div>
                  <h4>Nguyên liệu</h4>
                  <ul>
                    ${rec.ingredients
                      .map((ing) => {
                        const text = [ing.name, ing.amount ? `(${ing.amount})` : '', ing.role ? `— ${ing.role}` : '']
                          .filter(Boolean)
                          .join(' ');
                        return `<li>${escapeHtml(text)}</li>`;
                      })
                      .join('')}
                  </ul>
                </div>
                <div>
                  <h4>Cách thực hiện</h4>
                  <ol>
                    ${rec.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
                  </ol>
                </div>
              </div>
              <p class="caution-inline"><strong>Ai cần tránh / thận trọng:</strong> ${escapeHtml(rec.who_should_avoid)}</p>
            </article>`
          )
          .join('')}
      </section>`
    : '';

  const foodsHtml = foods.length
    ? `<section class="section">
        <h2>6. Bảng thực phẩm nền liên quan (${foods.length})</h2>
        <table>
          <thead>
            <tr>
              <th>Thực phẩm</th>
              <th>Nhóm</th>
              <th>Tính vị</th>
              <th>Ngũ Hành</th>
              <th>Lưu ý an toàn</th>
            </tr>
          </thead>
          <tbody>
            ${foods
              .map(
                (f) => `<tr>
                  <td><strong>${escapeHtml(f.name)}</strong></td>
                  <td>${escapeHtml(f.category)}</td>
                  <td>${escapeHtml(f.nature)} (${escapeHtml(f.flavors)})</td>
                  <td>${escapeHtml(f.five_element)}</td>
                  <td>${escapeHtml(f.cautions)}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </section>`
    : '';

  const kuHtml = knowledgeUnits.length
    ? `<section class="section">
        <h2>7. Tri thức cốt lõi trích yếu (${knowledgeUnits.length})</h2>
        <ul>
          ${knowledgeUnits
            .map(
              (ku) =>
                `<li><strong>[${escapeHtml(ku.layer.toUpperCase())}] ${escapeHtml(ku.title)}:</strong> ${escapeHtml(ku.summary)} <em>(${escapeHtml(ku.location || 'Đối chiếu biên tập')})</em></li>`
            )
            .join('')}
        </ul>
      </section>`
    : '';

  const sourcesHtml = sources.length
    ? `<section class="section">
        <h2>8. Nguồn tham chiếu &amp; Minh bạch bản quyền (${sources.length})</h2>
        <ol class="sources-list">
          ${sources
            .map(
              (src) =>
                `<li><strong>${escapeHtml(src.title)}</strong> — ${escapeHtml(src.author)} (${escapeHtml(src.year)}). <em>${escapeHtml(formatLicenceLabel(src.licence_status))}.</em></li>`
            )
            .join('')}
        </ol>
      </section>`
    : '';

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(guide.title)} — Bếp Thực Dưỡng (${escapeHtml(versionTag)})</title>
  <style>
    @page { size: A4; margin: 16mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: Georgia, "Times New Roman", serif;
      color: #1B1A17;
      background: #F8F6F1;
      line-height: 1.65;
      font-size: 14px;
    }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 20;
      background: #1B4D3E;
      color: #FFFFFF;
      padding: 12px 20px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 13px;
    }
    .toolbar-actions { display: flex; gap: 10px; align-items: center; }
    .btn {
      appearance: none;
      border: 1px solid rgba(255,255,255,0.35);
      background: #FFFFFF;
      color: #1B4D3E;
      padding: 8px 14px;
      border-radius: 6px;
      font-weight: 600;
      font-size: 13px;
      cursor: pointer;
      text-decoration: none;
    }
    .btn-ghost {
      background: transparent;
      color: #FFFFFF;
    }
    .sheet {
      max-width: 820px;
      margin: 24px auto 48px;
      background: #FFFFFF;
      border: 1px solid #DDD7CA;
      padding: 36px 40px;
    }
    .cover {
      border-bottom: 2px solid #1B4D3E;
      padding-bottom: 20px;
      margin-bottom: 24px;
    }
    .brand {
      font-family: system-ui, sans-serif;
      font-size: 11px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #1B4D3E;
      font-weight: 700;
    }
    h1 { font-size: 28px; line-height: 1.25; margin: 10px 0 8px; }
    h2 { font-size: 20px; color: #1B4D3E; margin: 28px 0 12px; border-bottom: 1px solid #DDD7CA; padding-bottom: 6px; }
    h3 { font-size: 16px; margin: 16px 0 6px; color: #1B1A17; }
    h4 { font-size: 13px; margin: 8px 0 6px; font-family: system-ui, sans-serif; color: #57534A; text-transform: uppercase; }
    .subtitle { color: #4A463E; font-size: 15px; margin: 0 0 14px; }
    .meta {
      font-family: system-ui, sans-serif;
      font-size: 12px;
      color: #57534A;
      margin: 4px 0 10px;
    }
    .ymyl-box {
      background: #FDF7EC;
      border: 1px solid #DFC48C;
      padding: 14px 16px;
      border-radius: 6px;
      margin: 18px 0;
      font-size: 13px;
      color: #563109;
    }
    .red-flag-box {
      background: #FDF2F0;
      border: 1px solid #E6B8AF;
      padding: 12px 14px;
      border-radius: 6px;
      margin: 12px 0;
      font-size: 13px;
      color: #7F2315;
    }
    .layers { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 14px 0; }
    .layer-card { border: 1px solid #DDD7CA; padding: 12px; border-radius: 6px; background: #FAF8F4; font-size: 13px; }
    .layer-modern { border-color: #1B4D3E; background: #F4F8F6; }
    .kicker { font-family: system-ui, sans-serif; font-size: 11px; font-weight: 700; color: #1B4D3E; margin-bottom: 4px; }
    .entry-block { border: 1px solid #ECE8DF; padding: 14px 16px; border-radius: 6px; margin-bottom: 14px; break-inside: avoid; }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 8px; }
    .caution-inline { font-size: 12.5px; color: #7C4D1E; margin-top: 10px; }
    .checklist li { margin-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; margin-top: 10px; }
    th, td { border: 1px solid #DDD7CA; padding: 7px 8px; text-align: left; vertical-align: top; }
    th { background: #F2EFE7; font-family: system-ui, sans-serif; font-size: 11.5px; }
    .footer {
      margin-top: 32px;
      padding-top: 14px;
      border-top: 1px solid #DDD7CA;
      font-family: system-ui, sans-serif;
      font-size: 11.5px;
      color: #57534A;
    }
    @media (max-width: 720px) {
      .sheet { margin: 0; border: 0; padding: 20px; }
      .layers, .two-col { grid-template-columns: 1fr; }
    }
    @media print {
      body { background: #FFFFFF; }
      .toolbar { display: none !important; }
      .sheet { margin: 0; border: 0; padding: 0; max-width: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div>
      <strong>Bếp Thực Dưỡng</strong> · Tài liệu Động (${escapeHtml(versionTag)})
    </div>
    <div class="toolbar-actions">
      <button type="button" class="btn" onclick="window.print()">Lưu thành PDF / In A4</button>
      <a class="btn btn-ghost" href="/api/guides/${encodeURIComponent(guide.slug)}/download?format=md">Tải Markdown (.md)</a>
    </div>
  </div>

  <main class="sheet">
    <header class="cover">
      <div class="brand">Bếp Thực Dưỡng · Thư viện Tài liệu Động (bepthucduong.org)</div>
      <h1>${escapeHtml(guide.title)}</h1>
      <p class="subtitle">${escapeHtml(guide.subtitle)}</p>
      <div class="meta">
        Phiên bản: <strong>${escapeHtml(versionTag)}</strong> · Cập nhật: ${escapeHtml(compiledAt.slice(0, 10))} · Rà soát: ${escapeHtml(guide.reviewed_by)} (${escapeHtml(guide.reviewed_at)})
      </div>
    </header>

    <aside class="ymyl-box">
      <p style="margin:0 0 8px;"><strong>Đối tượng cần thận trọng / tránh áp dụng máy móc:</strong> ${escapeHtml(guide.who_should_avoid)}</p>
      <p style="margin:0;"><strong>Khuyến cáo YMYL bắt buộc:</strong> ${escapeHtml(disclaimer)}</p>
    </aside>

    <section class="section">
      <h2>1. Giới thiệu &amp; Định hướng áp dụng</h2>
      <p><strong>Đối tượng phù hợp:</strong> ${escapeHtml(guide.audience)}</p>
      <p>${escapeHtml(guide.intro_markdown)}</p>
    </section>

    ${checklistHtml}
    ${conditionHtml}
    ${articlesHtml}
    ${recipesHtml}
    ${foodsHtml}
    ${kuHtml}
    ${sourcesHtml}

    <footer class="footer">
      Tổng hợp tự động từ kho dữ liệu đã rà soát tại ${escapeHtml(baseUrl)}/tai-lieu-mien-phi/${escapeHtml(guide.slug)} ·
      Công cụ tự đối chiếu thể trạng: ${escapeHtml(baseUrl)}/cong-cu · Kho công thức: ${escapeHtml(baseUrl)}/cong-thuc
    </footer>
  </main>
</body>
</html>`;
}

export async function compileLivingGuide(params: {
  guide: Guide;
  repo: Repository;
  cache: CacheStore;
  baseUrl: string;
}): Promise<CompiledGuideResult> {
  const { guide, repo, cache, baseUrl } = params;
  const normalizedBase = baseUrl.replace(/\/$/, '');

  // Chỉ lấy bài viết đã xuất bản (status = 'published') — tuyệt đối không để lọt draft/review
  const [publishedArticles, allRecipes, allFoods, condition, allUnits, allSources] = await Promise.all([
    repo.listArticles({ status: 'published' }),
    repo.listRecipes(),
    repo.listFoods(),
    guide.condition_slug ? repo.getConditionBySlug(guide.condition_slug) : Promise.resolve(null),
    repo.listKnowledgeUnits(),
    repo.listSources(),
  ]);

  const articles = selectGuideArticles(guide, publishedArticles);
  const recipes = selectGuideRecipes(guide, allRecipes, condition);
  const foods = selectGuideFoods(guide, allFoods);
  const knowledgeUnits = selectGuideKnowledgeUnits(guide, allUnits, condition);
  const sources = collectReferencedSources(allSources, condition, articles, recipes, foods, knowledgeUnits);

  // Sinh SHA-256 content_hash dựa trên nội dung thực tế đang có trong kho
  const canonicalPayload = JSON.stringify({
    guide: {
      id: guide.id,
      slug: guide.slug,
      title: guide.title,
      subtitle: guide.subtitle,
      condition_slug: guide.condition_slug,
      audience: guide.audience,
      intro_markdown: guide.intro_markdown,
      kitchen_checklist: guide.kitchen_checklist,
      rules: guide.rules,
      who_should_avoid: guide.who_should_avoid,
      disclaimer: guide.disclaimer,
      reviewed_by: guide.reviewed_by,
      reviewed_at: guide.reviewed_at,
    },
    condition: condition
      ? {
          id: condition.id,
          updated_at: condition.updated_at,
          summary: condition.summary,
          evidence_summary: condition.evidence_summary,
          diet_principles: condition.diet_principles,
          red_flags: condition.red_flags,
        }
      : null,
    articles: articles.map((a) => ({
      id: a.id,
      slug: a.slug,
      title: a.title,
      updated_at: a.updated_at,
      classic_section: a.classic_section,
      practice_section: a.practice_section,
      modern_section: a.modern_section,
      red_flags: a.red_flags,
    })),
    recipes: recipes.map((r) => ({
      id: r.id,
      slug: r.slug,
      updated_at: r.updated_at,
      who_should_avoid: r.who_should_avoid,
    })),
    foods: foods.map((f) => ({ id: f.id, slug: f.slug, updated_at: f.updated_at })),
    knowledgeUnits: knowledgeUnits.map((ku) => ({ id: ku.id, updated_at: ku.updated_at })),
    sources: sources.map((s) => ({ id: s.id, title: s.title, licence_status: s.licence_status })),
  });

  const contentHash = await sha256Hex(canonicalPayload);
  const cacheKey = `guide:compiled:${guide.slug}:${contentHash}`;
  const cached = await cache.get<CachedCompiledPayload>(cacheKey);

  if (cached) {
    return {
      guide: {
        ...guide,
        version_tag: cached.versionTag,
        last_content_hash: cached.contentHash,
        last_compiled_at: cached.compiledAt,
      },
      condition,
      versionTag: cached.versionTag,
      contentHash: cached.contentHash,
      compiledAt: cached.compiledAt,
      cacheStatus: 'HIT',
      counts: cached.counts,
      markdown: cached.markdown,
      printHtml: cached.printHtml,
    };
  }

  const compiledAt = new Date().toISOString();
  const versionTag = formatVersionTag(contentHash, compiledAt);
  const counts: CompiledGuideResult['counts'] = {
    articles: articles.length,
    recipes: recipes.length,
    foods: foods.length,
    knowledgeUnits: knowledgeUnits.length,
    sources: sources.length,
  };

  const markdown = buildMarkdown({
    guide,
    versionTag,
    compiledAt,
    baseUrl: normalizedBase,
    condition,
    articles,
    recipes,
    foods,
    knowledgeUnits,
    sources,
  });

  const printHtml = buildPrintHtml({
    guide,
    versionTag,
    compiledAt,
    baseUrl: normalizedBase,
    condition,
    articles,
    recipes,
    foods,
    knowledgeUnits,
    sources,
  });

  const payloadToCache: CachedCompiledPayload = {
    versionTag,
    contentHash,
    compiledAt,
    counts,
    markdown,
    printHtml,
  };

  await cache.set(cacheKey, payloadToCache, GUIDE_CACHE_TTL_SECONDS);

  // Đồng bộ metadata phiên bản & lưu snapshot (idempotent)
  if (guide.last_content_hash !== contentHash) {
    await repo.updateGuide(guide.id, {
      version_tag: versionTag,
      last_content_hash: contentHash,
      last_compiled_at: compiledAt,
    });
    await repo.recordGuideSnapshot({
      guide_id: guide.id,
      content_hash: contentHash,
      version_tag: versionTag,
      article_count: counts.articles,
      recipe_count: counts.recipes,
      food_count: counts.foods,
      ku_count: counts.knowledgeUnits,
      r2_pdf_key: '',
    });
  }

  return {
    guide: {
      ...guide,
      version_tag: versionTag,
      last_content_hash: contentHash,
      last_compiled_at: compiledAt,
    },
    condition,
    versionTag,
    contentHash,
    compiledAt,
    cacheStatus: 'MISS',
    counts,
    markdown,
    printHtml,
  };
}
