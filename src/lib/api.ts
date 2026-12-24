import type {
  AiJob,
  Article,
  AuditLog,
  BackupExportPayload,
  BackupSnapshotMeta,
  ClassicalMaster,
  Condition,
  Food,
  Guide,
  Herb,
  KnowledgeUnit,
  MediaAsset,
  MonitoringSummary,
  QuizQuestion,
  Recipe,
  SearchResult,
  SeoMetadata,
  Source,
  YmylViolation,
} from '../../core/domain/types';

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly details?: unknown
  ) {
    super(message);
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const errObj = (data as { error?: { message?: string; code?: string; details?: unknown } } | null)?.error;
    throw new ApiClientError(
      errObj?.message || `Yêu cầu thất bại (HTTP ${res.status})`,
      res.status,
      errObj?.code,
      errObj?.details
    );
  }
  return data as T;
}

export interface OverviewData {
  counts: {
    foods: number;
    herbs: number;
    recipes: number;
    conditions: number;
    articles: number;
    sources: number;
    masters: number;
    knowledge_units: number;
  };
  featuredArticles: Article[];
  featuredRecipes: Recipe[];
  featuredFoods: Food[];
}

export interface AdminDashboardData {
  articles: Article[];
  recipes: Recipe[];
  foods: Food[];
  herbs: Herb[];
  conditions: Condition[];
  sources: Source[];
  knowledgeUnits: KnowledgeUnit[];
  seo: SeoMetadata[];
  auditLogs: AuditLog[];
  ai: { jobs: AiJob[]; usedToday: number; dailyLimit: number };
  media: MediaAsset[];
}

export const api = {
  getOverview: () => requestJson<OverviewData>('/api/overview'),

  listFoods: (params?: { category?: string; element?: string; season?: string; nature?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category) qs.set('category', params.category);
    if (params?.element) qs.set('element', params.element);
    if (params?.season) qs.set('season', params.season);
    if (params?.nature) qs.set('nature', params.nature);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<{ items: Food[] }>(`/api/foods${suffix}`);
  },
  getFood: (slug: string) =>
    requestJson<{ food: Food; source: Source | null; relatedRecipes: Recipe[] }>(`/api/foods/${encodeURIComponent(slug)}`),

  listHerbs: (params?: { riskLevel?: string; element?: string }) => {
    const qs = new URLSearchParams();
    if (params?.riskLevel) qs.set('riskLevel', params.riskLevel);
    if (params?.element) qs.set('element', params.element);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<{ items: Herb[] }>(`/api/herbs${suffix}`);
  },
  getHerb: (slug: string) =>
    requestJson<{ herb: Herb; source: Source | null }>(`/api/herbs/${encodeURIComponent(slug)}`),

  listRecipes: (params?: { season?: string; organ?: string; goal?: string; avoid?: string }) => {
    const qs = new URLSearchParams();
    if (params?.season) qs.set('season', params.season);
    if (params?.organ) qs.set('organ', params.organ);
    if (params?.goal) qs.set('goal', params.goal);
    if (params?.avoid) qs.set('avoid', params.avoid);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<{ items: Recipe[] }>(`/api/recipes${suffix}`);
  },
  getRecipe: (slug: string) =>
    requestJson<{ recipe: Recipe; source: Source | null }>(`/api/recipes/${encodeURIComponent(slug)}`),

  listConditions: () => requestJson<{ items: Condition[] }>('/api/conditions'),
  getCondition: (slug: string) =>
    requestJson<{ condition: Condition; source: Source | null; articles: Article[] }>(
      `/api/conditions/${encodeURIComponent(slug)}`
    ),

  listArticles: (condition?: string) => {
    const suffix = condition ? `?condition=${encodeURIComponent(condition)}` : '';
    return requestJson<{ items: Article[] }>(`/api/articles${suffix}`);
  },
  getArticle: (slug: string) =>
    requestJson<{ article: Article; sources: Source[]; condition: Condition | null }>(
      `/api/articles/${encodeURIComponent(slug)}`
    ),

  listSources: () => requestJson<{ items: Source[] }>('/api/sources'),
  listMasters: () => requestJson<{ items: ClassicalMaster[] }>('/api/masters'),
  getMaster: (slug: string) =>
    requestJson<{ master: ClassicalMaster; sources: Source[]; knowledgeUnits: KnowledgeUnit[] }>(
      `/api/masters/${encodeURIComponent(slug)}`
    ),
  listKnowledgeUnits: () => requestJson<{ items: KnowledgeUnit[] }>('/api/knowledge-units'),

  search: (q: string) => requestJson<{ query: string; items: SearchResult[] }>(`/api/search?q=${encodeURIComponent(q)}`),

  listQuizQuestions: () => requestJson<{ items: QuizQuestion[] }>('/api/quiz/questions'),
  saveQuizResult: (payload: { tendency: string; score_yin_yang: number }) =>
    requestJson<{ saved: { id: string } }>('/api/quiz/results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  getSeo: (path: string) =>
    requestJson<{ meta: SeoMetadata; jsonLd: Record<string, unknown>[] }>(
      `/api/seo?path=${encodeURIComponent(path)}`
    ),

  // Living Books (Public)
  getGuides: () => requestJson<{ guides: Guide[] }>('/api/guides'),
  getGuideDetail: (slug: string) =>
    requestJson<{
      guide: Guide;
      condition: Condition | null;
      versionTag: string;
      contentHash: string;
      compiledAt: string;
      cacheStatus: 'HIT' | 'MISS';
      counts: {
        articles: number;
        recipes: number;
        foods: number;
        knowledgeUnits: number;
        sources: number;
      };
      markdown: string;
    }>(`/api/guides/${encodeURIComponent(slug)}`),
  getGuideDownloadUrl: (slug: string, format: 'print' | 'md' = 'print') =>
    `/api/guides/${encodeURIComponent(slug)}/download?format=${encodeURIComponent(format)}`,

  // Admin Auth (token kept strictly in React memory)
  getAdminAuthStatus: () => requestJson<{ mode: 'env_token' | 'claimed' | 'needs_setup' }>('/api/admin/auth/status'),
  setupAdminPassword: (password: string) =>
    requestJson<{ sessionToken: string }>('/api/admin/auth/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    }),
  loginAdmin: (credential: string) =>
    requestJson<{ sessionToken: string }>('/api/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: credential }),
    }),

  // Protected Admin Endpoints
  getAdminDashboard: (token: string) =>
    requestJson<AdminDashboardData>('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${token}` },
    }),
  checkYmyl: (token: string, fields: Record<string, string>) =>
    requestJson<{ passed: boolean; violations: YmylViolation[] }>('/api/admin/ymyl-check', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(fields),
    }),
  createSource: (token: string, payload: Record<string, unknown>) =>
    requestJson<{ item: Source }>('/api/admin/sources', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  createKnowledgeUnit: (token: string, payload: Record<string, unknown>) =>
    requestJson<{ item: KnowledgeUnit }>('/api/admin/knowledge-units', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  createFood: (token: string, payload: Record<string, unknown>) =>
    requestJson<{ item: Food }>('/api/admin/foods', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  createHerb: (token: string, payload: Record<string, unknown>) =>
    requestJson<{ item: Herb }>('/api/admin/herbs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  createRecipe: (token: string, payload: Record<string, unknown>) =>
    requestJson<{ item: Recipe }>('/api/admin/recipes', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  createCondition: (token: string, payload: Record<string, unknown>) =>
    requestJson<{ item: Condition }>('/api/admin/conditions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  createArticle: (token: string, payload: Record<string, unknown>) =>
    requestJson<{ item: Article }>('/api/admin/articles', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updateArticle: (token: string, id: string, payload: Record<string, unknown>) =>
    requestJson<{ item: Article }>(`/api/admin/articles/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  runAiDraft: (token: string, payload: { topic: string; condition_slug?: string; knowledge_unit_ids: string[] }) =>
    requestJson<{ job: AiJob; article: Article }>('/api/admin/ai/draft', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  reindexSearch: (token: string) =>
    requestJson<{ indexed: number }>('/api/admin/search/reindex', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }),
  upsertSeo: (token: string, payload: Omit<SeoMetadata, 'updated_at'>) =>
    requestJson<{ item: SeoMetadata }>('/api/admin/seo', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  uploadMedia: (token: string, file: File, altText: string) => {
    const form = new FormData();
    form.append('file', file);
    form.append('alt_text', altText);
    return requestJson<{ item: MediaAsset }>('/api/admin/media', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
  },
  getAdminMonitoring: (token: string) =>
    requestJson<MonitoringSummary>('/api/admin/monitoring', {
      headers: { Authorization: `Bearer ${token}` },
    }),
  listBackups: (token: string) =>
    requestJson<{ items: BackupSnapshotMeta[] }>('/api/admin/backups', {
      headers: { Authorization: `Bearer ${token}` },
    }),
  createBackup: (token: string, label: string) =>
    requestJson<{ item: BackupSnapshotMeta }>('/api/admin/backups', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ label }),
    }),
  restoreBackup: (token: string, id: string) =>
    requestJson<{ restored: BackupSnapshotMeta; indexed: number }>(`/api/admin/backups/${encodeURIComponent(id)}/restore`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }),
  exportBackup: (token: string) =>
    requestJson<BackupExportPayload>('/api/admin/backups/export', {
      headers: { Authorization: `Bearer ${token}` },
    }),
  getAdminGuides: (token: string) =>
    requestJson<{ guides: Guide[] }>('/api/admin/guides', {
      headers: { Authorization: `Bearer ${token}` },
    }),
  updateAdminGuide: (token: string, id: string, payload: Record<string, unknown>) =>
    requestJson<{ item: Guide }>(`/api/admin/guides/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
};
