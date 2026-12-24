import {
  SEED_ARTICLES,
  SEED_CONDITIONS,
  SEED_FOODS,
  SEED_HERBS,
  SEED_KNOWLEDGE_UNITS,
  SEED_MASTERS,
  SEED_QUIZ_QUESTIONS,
  SEED_RECIPES,
  SEED_SEO_METADATA,
  SEED_SOURCES,
} from '../../core/data/seedData';
import { SEED_LIVING_GUIDES } from '../../core/data/livingGuidesSeed';
import { NotFoundError } from '../../core/domain/errors';
import type {
  AiJob,
  AiJobStepLog,
  Article,
  ArticleStatus,
  AuditLog,
  BackupExportPayload,
  BackupSnapshotMeta,
  CacheStore,
  ClassicalMaster,
  Condition,
  Food,
  Guide,
  GuideSnapshot,
  Herb,
  KnowledgeLayer,
  KnowledgeUnit,
  MediaAsset,
  QuizQuestion,
  QuizResultRecord,
  Recipe,
  Repository,
  SearchResult,
  SeoMetadata,
  Source,
} from '../../core/domain/types';
import { toAsciiFold } from '../../core/domain/ymyl';

interface IndexedDocument {
  entity_type: SearchResult['entity_type'];
  entity_id: string;
  slug: string;
  title: string;
  titleAscii: string;
  body: string;
  bodyAscii: string;
  meta: string;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export class MemoryCacheStore implements CacheStore {
  private readonly store = new Map<string, { value: unknown; expiresAt: number }>();

  async get<T>(key: string): Promise<T | null> {
    const item = this.store.get(key);
    if (!item) return null;
    if (Date.now() > item.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return item.value as T;
  }

  async set<T>(key: string, value: T, ttlSeconds = 120): Promise<void> {
    this.store.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
  }

  async invalidatePrefix(prefix: string): Promise<void> {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }
}

export class MemoryRepository implements Repository {
  private sources: Source[] = structuredClone(SEED_SOURCES);
  private masters: ClassicalMaster[] = structuredClone(SEED_MASTERS);
  private knowledgeUnits: KnowledgeUnit[] = structuredClone(SEED_KNOWLEDGE_UNITS);
  private foods: Food[] = structuredClone(SEED_FOODS);
  private herbs: Herb[] = structuredClone(SEED_HERBS);
  private recipes: Recipe[] = structuredClone(SEED_RECIPES);
  private conditions: Condition[] = structuredClone(SEED_CONDITIONS);
  private articles: Article[] = structuredClone(SEED_ARTICLES);
  private guides: Guide[] = structuredClone(SEED_LIVING_GUIDES);
  private guideSnapshots: GuideSnapshot[] = [];
  private seoMeta: Map<string, SeoMetadata> = new Map(
    structuredClone(SEED_SEO_METADATA).map((m) => [m.path, m])
  );
  private quizQuestions: QuizQuestion[] = structuredClone(SEED_QUIZ_QUESTIONS);
  private quizResults: QuizResultRecord[] = [];
  private auditLogs: AuditLog[] = [
    {
      id: 'audit-init-01',
      actor: 'system',
      action: 'BOOTSTRAP_SEED',
      entity_type: 'system',
      entity_id: 'memory-init',
      detail: { note: 'Khởi tạo dữ liệu mẫu cục bộ đạt kiểm tra YMYL.' },
      created_at: '2026-12-20T08:00:00.000Z',
    },
  ];
  private aiJobs: AiJob[] = [];
  private mediaAssets: MediaAsset[] = [];
  private mediaBytes = new Map<string, Uint8Array>();
  private searchIndex = new Map<string, IndexedDocument>();
  private snapshots: Array<{
    meta: BackupSnapshotMeta;
    data: {
      sources: Source[];
      knowledgeUnits: KnowledgeUnit[];
      foods: Food[];
      herbs: Herb[];
      recipes: Recipe[];
      conditions: Condition[];
      articles: Article[];
      seoMeta: Array<[string, SeoMetadata]>;
    };
  }> = [];

  constructor() {
    this.rebuildSearchIndexSync();
    // Create initial baseline snapshot so rollback is immediately demonstrable
    void this.createSnapshot('Mốc khởi tạo Wave 1 (30 thực phẩm · 15 công thức · 5 bài viết)');
  }

  private indexKey(type: SearchResult['entity_type'], id: string): string {
    return `${type}:${id}`;
  }

  private reindexEntitySync(doc: Omit<IndexedDocument, 'titleAscii' | 'bodyAscii'>): void {
    this.searchIndex.set(this.indexKey(doc.entity_type, doc.entity_id), {
      ...doc,
      titleAscii: toAsciiFold(doc.title),
      bodyAscii: toAsciiFold(doc.body),
    });
  }

  private rebuildSearchIndexSync(): number {
    this.searchIndex.clear();

    for (const food of this.foods) {
      this.reindexEntitySync({
        entity_type: 'food',
        entity_id: food.id,
        slug: food.slug,
        title: food.name,
        body: `${food.scientific_name} ${food.category} ${food.nature} ${food.five_element} ${food.organs} ${food.season} ${food.modern_evidence_note} ${food.cautions}`,
        meta: `Thực phẩm · ${food.category} · Hành ${food.five_element} · Tính ${food.nature}`,
      });
    }

    for (const herb of this.herbs) {
      this.reindexEntitySync({
        entity_type: 'herb',
        entity_id: herb.id,
        slug: herb.slug,
        title: herb.name,
        body: `${herb.scientific_name} ${herb.nature} ${herb.five_element} ${herb.organs} ${herb.contraindications} ${herb.drug_interactions} ${herb.modern_evidence_note}`,
        meta: `Dược thảo · Rủi ro ${herb.risk_level} · Tính ${herb.nature}`,
      });
    }

    for (const recipe of this.recipes) {
      this.reindexEntitySync({
        entity_type: 'recipe',
        entity_id: recipe.id,
        slug: recipe.slug,
        title: recipe.name,
        body: `${recipe.health_goal} ${recipe.season} ${recipe.target_organs} ${recipe.yin_yang_note} ${recipe.five_element_balance} ${recipe.ingredients.map((i) => i.name).join(' ')} ${recipe.modern_evidence_note}`,
        meta: `Công thức · ${recipe.season} · ${recipe.prep_time_minutes} phút`,
      });
    }

    for (const cond of this.conditions) {
      this.reindexEntitySync({
        entity_type: 'condition',
        entity_id: cond.id,
        slug: cond.slug,
        title: cond.name,
        body: `${cond.summary} ${cond.evidence_summary} ${cond.diet_principles} ${cond.classic_view} ${cond.practice_view}`,
        meta: 'Phòng bệnh mạn tính',
      });
    }

    for (const article of this.articles) {
      if (article.status !== 'published') continue;
      this.reindexEntitySync({
        entity_type: 'article',
        entity_id: article.id,
        slug: article.slug,
        title: article.title,
        body: `${article.excerpt} ${article.classic_section} ${article.practice_section} ${article.modern_section}`,
        meta: 'Bài viết chuyên đề',
      });
    }

    for (const ku of this.knowledgeUnits) {
      this.reindexEntitySync({
        entity_type: 'knowledge',
        entity_id: ku.id,
        slug: ku.master_slug || ku.id,
        title: ku.title,
        body: `${ku.summary} ${ku.location}`,
        meta: `Tri thức (${ku.layer})`,
      });
    }

    return this.searchIndex.size;
  }

  async listSources(): Promise<Source[]> {
    return [...this.sources];
  }

  async getSourceById(id: string): Promise<Source | null> {
    return this.sources.find((s) => s.id === id) ?? null;
  }

  async listKnowledgeUnits(filter?: { layer?: KnowledgeLayer; masterSlug?: string }): Promise<KnowledgeUnit[]> {
    return this.knowledgeUnits.filter((ku) => {
      if (filter?.layer && ku.layer !== filter.layer) return false;
      if (filter?.masterSlug && ku.master_slug !== filter.masterSlug) return false;
      return true;
    });
  }

  async listMasters(): Promise<ClassicalMaster[]> {
    return [...this.masters].sort((a, b) => a.order_index - b.order_index);
  }

  async getMasterBySlug(slug: string): Promise<ClassicalMaster | null> {
    return this.masters.find((m) => m.slug === slug) ?? null;
  }

  async listFoods(filter?: { category?: string; element?: string; season?: string; nature?: string }): Promise<Food[]> {
    return this.foods.filter((f) => {
      if (filter?.category && toAsciiFold(f.category) !== toAsciiFold(filter.category)) return false;
      if (filter?.element && toAsciiFold(f.five_element) !== toAsciiFold(filter.element)) return false;
      if (filter?.nature && toAsciiFold(f.nature) !== toAsciiFold(filter.nature)) return false;
      if (filter?.season && !toAsciiFold(f.season).includes(toAsciiFold(filter.season))) return false;
      return true;
    });
  }

  async getFoodBySlug(slug: string): Promise<Food | null> {
    return this.foods.find((f) => f.slug === slug) ?? null;
  }

  async listHerbs(filter?: { riskLevel?: string; element?: string }): Promise<Herb[]> {
    return this.herbs.filter((h) => {
      if (filter?.riskLevel && h.risk_level !== filter.riskLevel) return false;
      if (filter?.element && toAsciiFold(h.five_element) !== toAsciiFold(filter.element)) return false;
      return true;
    });
  }

  async getHerbBySlug(slug: string): Promise<Herb | null> {
    return this.herbs.find((h) => h.slug === slug) ?? null;
  }

  async listRecipes(filter?: { season?: string; organ?: string; goal?: string; avoid?: string }): Promise<Recipe[]> {
    return this.recipes.filter((r) => {
      if (filter?.season && !toAsciiFold(r.season).includes(toAsciiFold(filter.season))) return false;
      if (filter?.organ && !toAsciiFold(r.target_organs).includes(toAsciiFold(filter.organ))) return false;
      if (filter?.goal && !toAsciiFold(r.health_goal).includes(toAsciiFold(filter.goal))) return false;
      if (filter?.avoid && toAsciiFold(r.who_should_avoid).includes(toAsciiFold(filter.avoid))) {
        // Exclude recipes that warn against the user's selected condition
        return false;
      }
      return true;
    });
  }

  async getRecipeBySlug(slug: string): Promise<Recipe | null> {
    return this.recipes.find((r) => r.slug === slug) ?? null;
  }

  async listConditions(): Promise<Condition[]> {
    return [...this.conditions];
  }

  async getConditionBySlug(slug: string): Promise<Condition | null> {
    return this.conditions.find((c) => c.slug === slug) ?? null;
  }

  async listArticles(filter?: { status?: ArticleStatus; includeUnpublished?: boolean; conditionSlug?: string }): Promise<Article[]> {
    return this.articles
      .filter((a) => {
        if (filter?.status) {
          if (a.status !== filter.status) return false;
        } else if (!filter?.includeUnpublished && a.status !== 'published') {
          return false;
        }
        if (filter?.conditionSlug && a.condition_slug !== filter.conditionSlug) return false;
        return true;
      })
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }

  async getArticleBySlug(slug: string, includeUnpublished = false): Promise<Article | null> {
    const found = this.articles.find((a) => a.slug === slug);
    if (!found) return null;
    if (!includeUnpublished && found.status !== 'published') return null;
    return found;
  }

  async getArticleById(id: string): Promise<Article | null> {
    return this.articles.find((a) => a.id === id) ?? null;
  }

  async search(query: string, limit = 25): Promise<SearchResult[]> {
    const qAscii = toAsciiFold(query);
    if (!qAscii) return [];
    const tokens = qAscii.split(/\s+/).filter(Boolean);

    const scored: Array<{ score: number; doc: IndexedDocument }> = [];

    for (const doc of this.searchIndex.values()) {
      let score = 0;
      let matchedAll = true;
      for (const token of tokens) {
        const inTitle = doc.titleAscii.includes(token);
        const inBody = doc.bodyAscii.includes(token);
        if (!inTitle && !inBody) {
          matchedAll = false;
          break;
        }
        if (inTitle) score += 10;
        if (inBody) score += 3;
      }
      if (matchedAll) {
        if (doc.titleAscii.startsWith(qAscii)) score += 15;
        scored.push({ score, doc });
      }
    }

    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ doc }) => ({
        entity_type: doc.entity_type,
        entity_id: doc.entity_id,
        slug: doc.slug,
        title: doc.title,
        snippet: doc.body.slice(0, 170).trim() + (doc.body.length > 170 ? '…' : ''),
        meta: doc.meta,
      }));
  }

  async reindexAll(): Promise<{ indexed: number }> {
    return { indexed: this.rebuildSearchIndexSync() };
  }

  async listSeoMetadata(): Promise<SeoMetadata[]> {
    return Array.from(this.seoMeta.values()).sort((a, b) => a.path.localeCompare(b.path));
  }

  async getSeoMetadata(path: string): Promise<SeoMetadata | null> {
    return this.seoMeta.get(path) ?? null;
  }

  async upsertSeoMetadata(meta: Omit<SeoMetadata, 'updated_at'>): Promise<SeoMetadata> {
    const record: SeoMetadata = {
      ...meta,
      updated_at: new Date().toISOString(),
    };
    this.seoMeta.set(record.path, record);
    return record;
  }

  async listQuizQuestions(): Promise<QuizQuestion[]> {
    return [...this.quizQuestions].sort((a, b) => a.order_index - b.order_index);
  }

  async saveQuizResult(record: Omit<QuizResultRecord, 'id' | 'created_at'>): Promise<QuizResultRecord> {
    const saved: QuizResultRecord = {
      ...record,
      id: makeId('qr'),
      created_at: new Date().toISOString(),
    };
    this.quizResults.unshift(saved);
    return saved;
  }

  async createSource(input: Omit<Source, 'id' | 'created_at' | 'updated_at'>): Promise<Source> {
    const now = new Date().toISOString();
    const record: Source = { ...input, id: makeId('src'), created_at: now, updated_at: now };
    this.sources.unshift(record);
    return record;
  }

  async createKnowledgeUnit(input: Omit<KnowledgeUnit, 'id' | 'created_at' | 'updated_at'>): Promise<KnowledgeUnit> {
    const now = new Date().toISOString();
    const record: KnowledgeUnit = { ...input, id: makeId('ku'), created_at: now, updated_at: now };
    this.knowledgeUnits.unshift(record);
    this.reindexEntitySync({
      entity_type: 'knowledge',
      entity_id: record.id,
      slug: record.master_slug || record.id,
      title: record.title,
      body: `${record.summary} ${record.location}`,
      meta: `Tri thức (${record.layer})`,
    });
    return record;
  }

  async createFood(input: Omit<Food, 'id' | 'created_at' | 'updated_at'>): Promise<Food> {
    const now = new Date().toISOString();
    const record: Food = { ...input, id: makeId('food'), created_at: now, updated_at: now };
    this.foods.unshift(record);
    this.reindexEntitySync({
      entity_type: 'food',
      entity_id: record.id,
      slug: record.slug,
      title: record.name,
      body: `${record.scientific_name} ${record.category} ${record.nature} ${record.five_element} ${record.organs} ${record.season} ${record.modern_evidence_note} ${record.cautions}`,
      meta: `Thực phẩm · ${record.category} · Hành ${record.five_element} · Tính ${record.nature}`,
    });
    return record;
  }

  async createHerb(input: Omit<Herb, 'id' | 'created_at' | 'updated_at'>): Promise<Herb> {
    const now = new Date().toISOString();
    const record: Herb = { ...input, id: makeId('herb'), created_at: now, updated_at: now };
    this.herbs.unshift(record);
    this.reindexEntitySync({
      entity_type: 'herb',
      entity_id: record.id,
      slug: record.slug,
      title: record.name,
      body: `${record.scientific_name} ${record.nature} ${record.five_element} ${record.organs} ${record.contraindications} ${record.drug_interactions} ${record.modern_evidence_note}`,
      meta: `Dược thảo · Rủi ro ${record.risk_level} · Tính ${record.nature}`,
    });
    return record;
  }

  async createRecipe(input: Omit<Recipe, 'id' | 'created_at' | 'updated_at'>): Promise<Recipe> {
    const now = new Date().toISOString();
    const record: Recipe = { ...input, id: makeId('rec'), created_at: now, updated_at: now };
    this.recipes.unshift(record);
    this.reindexEntitySync({
      entity_type: 'recipe',
      entity_id: record.id,
      slug: record.slug,
      title: record.name,
      body: `${record.health_goal} ${record.season} ${record.target_organs} ${record.yin_yang_note} ${record.five_element_balance} ${record.ingredients.map((i) => i.name).join(' ')} ${record.modern_evidence_note}`,
      meta: `Công thức · ${record.season} · ${record.prep_time_minutes} phút`,
    });
    return record;
  }

  async createCondition(input: Omit<Condition, 'id' | 'created_at' | 'updated_at'>): Promise<Condition> {
    const now = new Date().toISOString();
    const record: Condition = { ...input, id: makeId('cond'), created_at: now, updated_at: now };
    this.conditions.unshift(record);
    this.reindexEntitySync({
      entity_type: 'condition',
      entity_id: record.id,
      slug: record.slug,
      title: record.name,
      body: `${record.summary} ${record.evidence_summary} ${record.diet_principles} ${record.classic_view} ${record.practice_view}`,
      meta: 'Phòng bệnh mạn tính',
    });
    return record;
  }

  async createArticle(input: Omit<Article, 'id' | 'created_at' | 'updated_at'>): Promise<Article> {
    const now = new Date().toISOString();
    const record: Article = { ...input, id: makeId('art'), created_at: now, updated_at: now };
    this.articles.unshift(record);
    if (record.status === 'published') {
      this.reindexEntitySync({
        entity_type: 'article',
        entity_id: record.id,
        slug: record.slug,
        title: record.title,
        body: `${record.excerpt} ${record.classic_section} ${record.practice_section} ${record.modern_section}`,
        meta: 'Bài viết chuyên đề',
      });
    }
    return record;
  }

  async updateArticle(id: string, patch: Partial<Article>): Promise<Article> {
    const index = this.articles.findIndex((a) => a.id === id);
    if (index === -1) {
      throw new NotFoundError('Không tìm thấy bài viết cần cập nhật.');
    }
    const updated: Article = {
      ...this.articles[index],
      ...patch,
      id: this.articles[index].id,
      updated_at: new Date().toISOString(),
    };
    this.articles[index] = updated;
    if (updated.status === 'published') {
      this.reindexEntitySync({
        entity_type: 'article',
        entity_id: updated.id,
        slug: updated.slug,
        title: updated.title,
        body: `${updated.excerpt} ${updated.classic_section} ${updated.practice_section} ${updated.modern_section}`,
        meta: 'Bài viết chuyên đề',
      });
    } else {
      this.searchIndex.delete(this.indexKey('article', updated.id));
    }
    return updated;
  }

  async addAuditLog(entry: Omit<AuditLog, 'id' | 'created_at'>): Promise<AuditLog> {
    const record: AuditLog = {
      ...entry,
      id: makeId('audit'),
      created_at: new Date().toISOString(),
    };
    this.auditLogs.unshift(record);
    return record;
  }

  async listAuditLogs(limit = 100): Promise<AuditLog[]> {
    return this.auditLogs.slice(0, limit);
  }

  async createAiJob(input: { topic: string; knowledge_unit_ids: string[] }): Promise<AiJob> {
    const now = new Date().toISOString();
    const job: AiJob = {
      id: makeId('aijob'),
      topic: input.topic,
      knowledge_unit_ids: input.knowledge_unit_ids,
      status: 'running',
      error_message: '',
      steps: [],
      created_at: now,
      updated_at: now,
    };
    this.aiJobs.unshift(job);
    return job;
  }

  async updateAiJob(id: string, patch: Partial<AiJob>): Promise<AiJob> {
    const idx = this.aiJobs.findIndex((j) => j.id === id);
    if (idx === -1) throw new NotFoundError('Không tìm thấy tác vụ AI.');
    const updated: AiJob = {
      ...this.aiJobs[idx],
      ...patch,
      id: this.aiJobs[idx].id,
      updated_at: new Date().toISOString(),
    };
    this.aiJobs[idx] = updated;
    return updated;
  }

  async appendAiJobStep(
    jobId: string,
    step: Omit<AiJobStepLog, 'id' | 'job_id' | 'created_at'>
  ): Promise<AiJobStepLog> {
    const job = this.aiJobs.find((j) => j.id === jobId);
    if (!job) throw new NotFoundError('Không tìm thấy tác vụ AI.');
    const log: AiJobStepLog = {
      ...step,
      id: makeId('step'),
      job_id: jobId,
      created_at: new Date().toISOString(),
    };
    job.steps.push(log);
    job.updated_at = log.created_at;
    return log;
  }

  async listAiJobs(limit = 50): Promise<AiJob[]> {
    return this.aiJobs.slice(0, limit);
  }

  async countTodayAiJobs(): Promise<number> {
    const todayPrefix = new Date().toISOString().slice(0, 10);
    return this.aiJobs.filter((j) => j.created_at.startsWith(todayPrefix)).length;
  }

  async failStaleAiJobs(maxAgeMinutes: number): Promise<number> {
    const cutoff = Date.now() - maxAgeMinutes * 60 * 1000;
    let count = 0;
    for (const job of this.aiJobs) {
      if ((job.status === 'running' || job.status === 'queued') && Date.parse(job.updated_at) < cutoff) {
        job.status = 'failed';
        job.error_message = `Tác vụ vượt quá thời gian xử lý (${maxAgeMinutes} phút).`;
        job.updated_at = new Date().toISOString();
        count += 1;
      }
    }
    return count;
  }

  async saveMediaAsset(asset: Omit<MediaAsset, 'id' | 'created_at'>, bytes: Uint8Array): Promise<MediaAsset> {
    const record: MediaAsset = {
      ...asset,
      id: makeId('media'),
      created_at: new Date().toISOString(),
    };
    this.mediaAssets.unshift(record);
    this.mediaBytes.set(record.id, bytes);
    return record;
  }

  async listMediaAssets(): Promise<MediaAsset[]> {
    return [...this.mediaAssets];
  }

  async getMediaAssetBytes(id: string): Promise<{ asset: MediaAsset; bytes: Uint8Array } | null> {
    const asset = this.mediaAssets.find((a) => a.id === id);
    const bytes = this.mediaBytes.get(id);
    if (!asset || !bytes) return null;
    return { asset, bytes };
  }

  async createSnapshot(label: string): Promise<BackupSnapshotMeta> {
    const meta: BackupSnapshotMeta = {
      id: makeId('snap'),
      label: label.trim() || 'Bản sao lưu thủ công',
      created_at: new Date().toISOString(),
      counts: {
        sources: this.sources.length,
        knowledge_units: this.knowledgeUnits.length,
        foods: this.foods.length,
        herbs: this.herbs.length,
        recipes: this.recipes.length,
        conditions: this.conditions.length,
        articles: this.articles.length,
      },
    };
    this.snapshots.unshift({
      meta,
      data: {
        sources: structuredClone(this.sources),
        knowledgeUnits: structuredClone(this.knowledgeUnits),
        foods: structuredClone(this.foods),
        herbs: structuredClone(this.herbs),
        recipes: structuredClone(this.recipes),
        conditions: structuredClone(this.conditions),
        articles: structuredClone(this.articles),
        seoMeta: structuredClone(Array.from(this.seoMeta.entries())),
      },
    });
    if (this.snapshots.length > 15) {
      this.snapshots = this.snapshots.slice(0, 15);
    }
    return meta;
  }

  async listSnapshots(): Promise<BackupSnapshotMeta[]> {
    return this.snapshots.map((s) => s.meta);
  }

  async restoreSnapshot(id: string): Promise<{ restored: BackupSnapshotMeta; indexed: number }> {
    const found = this.snapshots.find((s) => s.meta.id === id);
    if (!found) {
      throw new NotFoundError('Không tìm thấy bản sao lưu yêu cầu để khôi phục.');
    }
    this.sources = structuredClone(found.data.sources);
    this.knowledgeUnits = structuredClone(found.data.knowledgeUnits);
    this.foods = structuredClone(found.data.foods);
    this.herbs = structuredClone(found.data.herbs);
    this.recipes = structuredClone(found.data.recipes);
    this.conditions = structuredClone(found.data.conditions);
    this.articles = structuredClone(found.data.articles);
    this.seoMeta = new Map(structuredClone(found.data.seoMeta));
    const indexed = this.rebuildSearchIndexSync();
    return { restored: found.meta, indexed };
  }

  async exportBackupData(): Promise<BackupExportPayload> {
    return {
      exported_at: new Date().toISOString(),
      schema_version: '0001_init',
      sources: structuredClone(this.sources),
      knowledge_units: structuredClone(this.knowledgeUnits),
      foods: structuredClone(this.foods),
      herbs: structuredClone(this.herbs),
      recipes: structuredClone(this.recipes),
      conditions: structuredClone(this.conditions),
      articles: structuredClone(this.articles),
      seo_metadata: Array.from(this.seoMeta.values()).map((m) => structuredClone(m)),
    };
  }

  async listGuides(filter?: { includeDrafts?: boolean }): Promise<Guide[]> {
    return this.guides
      .filter((g) => (filter?.includeDrafts ? true : g.status === 'published'))
      .map((g) => structuredClone(g));
  }

  async getGuideBySlug(slug: string, includeDrafts = false): Promise<Guide | null> {
    const found = this.guides.find((g) => g.slug === slug && (includeDrafts || g.status === 'published'));
    return found ? structuredClone(found) : null;
  }

  async getGuideById(id: string): Promise<Guide | null> {
    const found = this.guides.find((g) => g.id === id);
    return found ? structuredClone(found) : null;
  }

  async updateGuide(id: string, patch: Partial<Guide>): Promise<Guide> {
    const idx = this.guides.findIndex((g) => g.id === id);
    if (idx < 0) throw new NotFoundError('Không tìm thấy tài liệu cẩm nang.');
    const current = this.guides[idx];
    const merged: Guide = {
      ...current,
      ...patch,
      id: current.id,
      slug: current.slug,
      updated_at: new Date().toISOString(),
    };
    this.guides[idx] = merged;
    return structuredClone(merged);
  }

  async incrementGuideDownloadCount(slug: string): Promise<void> {
    const target = this.guides.find((g) => g.slug === slug);
    if (target) {
      target.download_count += 1;
    }
  }

  async recordGuideSnapshot(snapshot: Omit<GuideSnapshot, 'id' | 'created_at'>): Promise<void> {
    const exists = this.guideSnapshots.some(
      (s) => s.guide_id === snapshot.guide_id && s.content_hash === snapshot.content_hash
    );
    if (exists) return;
    this.guideSnapshots.unshift({
      id: makeId('gsnap'),
      ...snapshot,
      created_at: new Date().toISOString(),
    });
  }
}
