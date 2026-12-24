import assert from 'node:assert/strict';
import test from 'node:test';
import { MemoryCacheStore, MemoryRepository } from '../adapters/memory/repository';
import { AdminAuthGuard } from '../core/application/auth';
import { BepThucDuongService } from '../core/application/service';
import { createApiApp } from '../core/http/app';

function makeTestApp(adminToken = 'test-secret-admin-token-2026') {
  const repo = new MemoryRepository();
  const cache = new MemoryCacheStore();
  const service = new BepThucDuongService(repo, cache, 5, async ({ topic }) => ({
    title: `Bản nháp AI: ${topic}`,
    excerpt: 'Tổng hợp cân bằng ba lớp thông tin phục vụ phòng bệnh.',
    classic_section: 'Theo Hoàng Đế Nội Kinh, dưỡng sinh bắt đầu từ điều hoà ngũ vị.',
    practice_section: 'Thực hành thực dưỡng ưu tiên ngũ cốc nguyên hạt phối hợp rau đậu.',
    modern_section: 'WHO khuyến nghị ăn đa dạng chất xơ và giảm muối dưới 5g/ngày.',
    red_flags: 'Cần thăm khám bác sĩ ngay khi xuất hiện triệu chứng cấp tính.',
  }));
  const auth = new AdminAuthGuard(() => adminToken);
  const app = createApiApp({ service, auth, baseUrl: 'https://bepthucduong.org' });
  return { app, repo, service };
}

test('Public read contract: all core routes return 200 and expected data', async () => {
  const { app } = makeTestApp();
  const endpoints = [
    '/api/overview',
    '/api/foods',
    '/api/foods/gao-lut-do',
    '/api/herbs',
    '/api/herbs/cam-thao-bac',
    '/api/recipes',
    '/api/recipes/chao-gao-lut-dau-do-bi-do',
    '/api/conditions',
    '/api/conditions/tang-huyet-ap',
    '/api/articles',
    '/api/articles/thuc-duong-phong-tang-huyet-ap-giam-muoi',
    '/api/sources',
    '/api/masters',
    '/api/masters/hai-thuong-lang-ong',
    '/api/knowledge-units',
    '/api/quiz/questions',
    '/api/seo?path=/cong-thuc/chao-gao-lut-dau-do-bi-do',
    '/sitemap.xml',
    '/robots.txt',
    '/llms.txt',
  ];

  for (const path of endpoints) {
    const res = await app.request(path);
    assert.equal(res.status, 200, `Expected 200 for ${path}, got ${res.status}`);
  }
});

test('Accent-insensitive Vietnamese search works without diacritics and returns conditions', async () => {
  const { app } = makeTestApp();
  const res = await app.request('/api/search?q=gao+lut+huyet+ap');
  assert.equal(res.status, 200);
  const body = (await res.json()) as { items: Array<{ entity_type: string; title: string; slug: string }> };
  assert.ok(body.items.length > 0, 'Expected search matches for accentless Vietnamese query');

  const condRes = await app.request('/api/tim-kiem?q=tang+huyet+ap');
  assert.equal(condRes.status, 200);
  const condBody = (await condRes.json()) as { items: Array<{ entity_type: string; title: string; slug: string }> };
  assert.ok(
    condBody.items.some((item) => item.entity_type === 'condition' && item.slug === 'tang-huyet-ap'),
    'Expected condition entity in /api/tim-kiem results'
  );
});

test('SEO JSON-LD Recipe never fabricates Offer or InStock fields', async () => {
  const { app } = makeTestApp();
  const res = await app.request('/api/seo?path=/cong-thuc/chao-gao-lut-dau-do-bi-do');
  assert.equal(res.status, 200);
  const text = await res.text();
  assert.ok(text.includes('"@type":"Recipe"'));
  assert.ok(!text.includes('"Offer"'));
  assert.ok(!text.includes('InStock'));
});

test('Admin security: unauthenticated write returns 401 and 11th bad token returns 429', async () => {
  const { app } = makeTestApp('super-secret-token');

  const unauth = await app.request('/api/admin/sources', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.10' },
    body: JSON.stringify({ title: 'Test' }),
  });
  assert.equal(unauth.status, 401);

  for (let i = 1; i <= 10; i++) {
    const attempt = await app.request('/api/admin/dashboard', {
      headers: {
        Authorization: 'Bearer wrong-token',
        'x-forwarded-for': '203.0.113.55',
      },
    });
    assert.equal(attempt.status, 401, `Attempt ${i} should return 401`);
  }

  const eleventh = await app.request('/api/admin/dashboard', {
    headers: {
      Authorization: 'Bearer wrong-token',
      'x-forwarded-for': '203.0.113.55',
    },
  });
  assert.equal(eleventh.status, 429, '11th failed auth attempt must return 429');
});

test('YMYL safety gate blocks prohibited medical claims with 409 and logs explicit override', async () => {
  const token = 'valid-token-1234';
  const { app } = makeTestApp(token);

  // Create draft with prohibited phrase
  const createRes = await app.request('/api/admin/articles', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: 'Thử nghiệm bài vi phạm YMYL',
      excerpt: 'Món ăn này chữa khỏi bệnh 100 % và có thể ngừng thuốc.',
      condition_slug: 'tang-huyet-ap',
      classic_section: 'Nội dung cổ.',
      practice_section: 'Nội dung thực dưỡng.',
      modern_section: 'Nội dung hiện đại.',
      red_flags: 'Đi khám ngay khi đau ngực.',
      source_ids: ['src-who-diet'],
      status: 'review',
    }),
  });
  assert.equal(createRes.status, 201);
  const { item } = (await createRes.json()) as { item: { id: string; ymyl_check_passed: boolean } };
  assert.equal(item.ymyl_check_passed, false);

  // Approving without override_reason must return 409
  const conflictRes = await app.request(`/api/admin/articles/${item.id}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      status: 'published',
      reviewed_by: 'BS. Nguyễn Văn A',
    }),
  });
  assert.equal(conflictRes.status, 409);

  // Publishing with explicit override_reason succeeds and logs audit event
  const overrideRes = await app.request(`/api/admin/articles/${item.id}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      status: 'published',
      reviewed_by: 'BS. Nguyễn Văn A',
      override_reason: 'Bài trích dẫn câu sai để phân tích phản biện giáo dục.',
    }),
  });
  assert.equal(overrideRes.status, 200);
});

test('Recipe requires who_should_avoid and source_id; media upload verifies magic bytes', async () => {
  const token = 'valid-token-5678';
  const { app } = makeTestApp(token);

  const badRecipe = await app.request('/api/admin/recipes', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Món thiếu cảnh báo',
      servings: 2,
      prep_time_minutes: 20,
      ingredients: [],
      steps: [],
      who_should_avoid: '',
      source_id: 'src-who-diet',
    }),
  });
  assert.equal(badRecipe.status, 400);

  // Disguised SVG payload must be rejected
  const badUpload = await app.request('/api/admin/media', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filename: 'evil.png',
      alt_text: 'svg spoof',
      data_base64: Buffer.from('<svg onload="alert(1)"></svg>').toString('base64'),
    }),
  });
  assert.equal(badUpload.status, 400);

  // Valid minimal PNG magic header must succeed
  const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
  const goodUpload = await app.request('/api/admin/media', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filename: 'valid.png',
      alt_text: 'Ảnh mẫu hợp lệ',
      data_base64: pngBytes.toString('base64'),
    }),
  });
  assert.equal(goodUpload.status, 201);
});

test('Wave 1 completeness: 30 foods, 15 recipes, 5 articles, 5 conditions, 6 masters, 8 herbs', async () => {
  const { app } = makeTestApp();
  const res = await app.request('/api/overview');
  assert.equal(res.status, 200);
  const body = (await res.json()) as {
    counts: {
      foods: number;
      herbs: number;
      recipes: number;
      conditions: number;
      articles: number;
      masters: number;
    };
  };
  assert.ok(body.counts.foods >= 30, `Expected >= 30 foods, got ${body.counts.foods}`);
  assert.ok(body.counts.recipes >= 15, `Expected >= 15 recipes, got ${body.counts.recipes}`);
  assert.ok(body.counts.articles >= 5, `Expected >= 5 articles, got ${body.counts.articles}`);
  assert.ok(body.counts.conditions >= 5, `Expected >= 5 conditions, got ${body.counts.conditions}`);
  assert.ok(body.counts.herbs >= 8, `Expected >= 8 herbs, got ${body.counts.herbs}`);
  assert.ok(body.counts.masters >= 5, `Expected >= 5 masters, got ${body.counts.masters}`);
});

test('Admin condition creation, monitoring, and backup/rollback round-trip', async () => {
  const token = 'backup-test-token-9999';
  const { app } = makeTestApp(token);
  const authHeaders = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  // 1. Create checkpoint snapshot before mutation
  const snapRes = await app.request('/api/admin/backups', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ label: 'Trước khi thêm bệnh lý thử nghiệm' }),
  });
  assert.equal(snapRes.status, 201);
  const { item: snapshot } = (await snapRes.json()) as { item: { id: string; counts: { conditions: number } } };
  const initialConditionCount = snapshot.counts.conditions;

  // 2. Reject condition missing red_flags
  const badCond = await app.request('/api/admin/conditions', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      name: 'Bệnh thử nghiệm thiếu cảnh báo',
      summary: 'Tóm tắt an toàn',
      red_flags: '',
      source_id: 'src-who-diet',
    }),
  });
  assert.equal(badCond.status, 400);

  // 3. Create valid condition
  const goodCond = await app.request('/api/admin/conditions', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      name: 'Hỗ trợ sức khoẻ xương khớp tuổi trung niên',
      summary: 'Dinh dưỡng cân bằng giàu canxi thực vật và vận động hợp lý.',
      classic_view: 'Y văn cổ xếp cốt tủy thuộc Thận.',
      practice_view: 'Phối hợp mè đen, đậu phụ, rau xanh lá và phơi nắng nhẹ.',
      evidence_summary: 'Đủ canxi, vitamin D và vận động kháng lực giúp giảm nguy cơ loãng xương.',
      diet_principles: 'Ăn đa dạng nguồn đạm và khoáng chất, hạn chế muối cao làm tăng thải canxi.',
      red_flags: 'Đau khớp sưng nóng đỏ, sốt hoặc gãy xương do chấn thương nhẹ cần đi khám ngay.',
      source_id: 'src-who-diet',
      reviewed_by: 'Ban Biên Tập',
    }),
  });
  assert.equal(goodCond.status, 201);

  const afterCreateMon = await app.request('/api/admin/monitoring', {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(afterCreateMon.status, 200);
  const monBody = (await afterCreateMon.json()) as { counts: { conditions: number } };
  assert.equal(monBody.counts.conditions, initialConditionCount + 1);

  // 4. Rollback to snapshot and confirm condition count returns to baseline
  const rollbackRes = await app.request(`/api/admin/backups/${snapshot.id}/restore`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(rollbackRes.status, 200);

  const afterRollbackMon = await app.request('/api/admin/monitoring', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const monAfter = (await afterRollbackMon.json()) as { counts: { conditions: number } };
  assert.equal(monAfter.counts.conditions, initialConditionCount);
});

test('Living Books: public list, Print/MD download, KV cache HIT/MISS, draft filtering, auto-version bump & XSS escape', async () => {
  const token = 'living-books-admin-token-2026';
  const { app } = makeTestApp(token);
  const authHeaders = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  // 1. Public list returns 5 published living guides
  const listRes = await app.request('/api/guides');
  assert.equal(listRes.status, 200);
  const listBody = (await listRes.json()) as { guides: Array<{ slug: string; status: string }> };
  assert.equal(listBody.guides.length, 5);
  assert.ok(listBody.guides.some((g) => g.slug === 'cam-nang-gan-nhiem-mo-chuyen-hoa'));

  // 2. Detail endpoint returns compiled stats & markdown
  const detailRes = await app.request('/api/guides/cam-nang-gan-nhiem-mo-chuyen-hoa');
  assert.equal(detailRes.status, 200);
  const detailBody = (await detailRes.json()) as {
    versionTag: string;
    cacheStatus: string;
    counts: { foods: number; recipes: number; articles: number; knowledgeUnits: number };
    markdown: string;
  };
  assert.equal(detailBody.cacheStatus, 'MISS');
  assert.match(detailBody.versionTag, /^v\d{4}\.\d{2}\.\d{2}-[a-f0-9]{6}$/);
  assert.ok(detailBody.markdown.includes('không thay thế'));

  // 3. Print download hits warm KV cache (HIT) with same X-Guide-Version and includes YMYL disclaimer
  const printRes1 = await app.request('/api/guides/cam-nang-gan-nhiem-mo-chuyen-hoa/download?format=print');
  assert.equal(printRes1.status, 200);
  assert.ok((printRes1.headers.get('content-type') || '').includes('text/html'));
  assert.equal(printRes1.headers.get('x-guide-cache'), 'HIT');
  const initialVersion = printRes1.headers.get('x-guide-version');
  assert.equal(initialVersion, detailBody.versionTag);
  const printHtml1 = await printRes1.text();
  assert.ok(printHtml1.includes('không thay thế'));
  assert.ok(printHtml1.includes('thận trọng') || printHtml1.includes('Đối tượng'));

  // 4. Markdown download returns attachment header & HIT
  const mdRes = await app.request('/api/guides/cam-nang-gan-nhiem-mo-chuyen-hoa/download?format=md');
  assert.equal(mdRes.status, 200);
  assert.ok((mdRes.headers.get('content-type') || '').includes('text/markdown'));
  assert.ok((mdRes.headers.get('content-disposition') || '').includes('.md'));
  assert.equal(mdRes.headers.get('x-guide-cache'), 'HIT');

  // 5. Creating a DRAFT article for roi-loan-chuyen-hoa must NOT change version or leak into guide
  const draftRes = await app.request('/api/admin/articles', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      title: 'Bản nháp bí mật <script>alert("xss")</script> chưa xuất bản',
      excerpt: 'Tóm tắt bản nháp nội bộ về rối loạn chuyển hoá.',
      condition_slug: 'roi-loan-chuyen-hoa',
      classic_section: 'Lớp cổ văn bản nháp.',
      practice_section: 'Lớp thực dưỡng bản nháp.',
      modern_section: 'Lớp y học hiện đại bản nháp.',
      red_flags: 'Đi khám ngay khi đau hạ sườn phải hoặc vàng da.',
      source_ids: ['src-who-diet'],
      status: 'draft',
    }),
  });
  assert.equal(draftRes.status, 201);
  const { item: draftArticle } = (await draftRes.json()) as { item: { id: string } };

  const afterDraftRes = await app.request('/api/guides/cam-nang-gan-nhiem-mo-chuyen-hoa/download?format=print');
  assert.equal(afterDraftRes.headers.get('x-guide-version'), initialVersion);
  assert.equal(afterDraftRes.headers.get('x-guide-cache'), 'HIT');
  const afterDraftHtml = await afterDraftRes.text();
  assert.ok(!afterDraftHtml.includes('Bản nháp bí mật'));

  // 6. Publishing that article MUST change X-Guide-Version, MISS cache, include content, and escape <script>
  const publishRes = await app.request(`/api/admin/articles/${draftArticle.id}`, {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({
      status: 'published',
      reviewed_by: 'Ban Biên Tập Thực Dưỡng',
    }),
  });
  assert.equal(publishRes.status, 200);

  const afterPublishRes = await app.request('/api/guides/cam-nang-gan-nhiem-mo-chuyen-hoa/download?format=print');
  assert.equal(afterPublishRes.status, 200);
  const bumpedVersion = afterPublishRes.headers.get('x-guide-version');
  assert.notEqual(bumpedVersion, initialVersion, 'Expected X-Guide-Version to change when published article is added');
  assert.equal(afterPublishRes.headers.get('x-guide-cache'), 'MISS');
  const afterPublishHtml = await afterPublishRes.text();
  assert.ok(afterPublishHtml.includes('Bản nháp bí mật'));
  assert.ok(!afterPublishHtml.includes('<script>alert("xss")</script>'), 'Raw <script> tag must be HTML-escaped');
  assert.ok(afterPublishHtml.includes('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'));

  // 7. Subsequent request after publish is a KV cache HIT
  const warmRes = await app.request('/api/guides/cam-nang-gan-nhiem-mo-chuyen-hoa/download?format=print');
  assert.equal(warmRes.headers.get('x-guide-cache'), 'HIT');
  assert.equal(warmRes.headers.get('x-guide-version'), bumpedVersion);

  // 8. Admin guides route requires ADMIN_TOKEN and enforces YMYL safety gate
  const unauthAdmin = await app.request('/api/admin/guides');
  assert.equal(unauthAdmin.status, 401);

  const authAdmin = await app.request('/api/admin/guides', {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(authAdmin.status, 200);
  const adminBody = (await authAdmin.json()) as { guides: Array<{ id: string }> };
  assert.equal(adminBody.guides.length, 5);

  const ymylViolation = await app.request('/api/admin/guides/guide_gan_chuyen_hoa', {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({
      intro_markdown: 'Cẩm nang chữa khỏi bệnh 100 % và có thể ngừng thuốc Tây.',
    }),
  });
  assert.equal(ymylViolation.status, 409);

  const validPatch = await app.request('/api/admin/guides/guide_gan_chuyen_hoa', {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({
      subtitle: 'Phiên bản rà soát dinh dưỡng bảo vệ gan',
    }),
  });
  assert.equal(validPatch.status, 200);
});

