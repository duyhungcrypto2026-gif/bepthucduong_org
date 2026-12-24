import { SEED_MASTERS, SEED_QUIZ_QUESTIONS } from '../../core/data/seedData';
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
  GuideRules,
  GuideSnapshot,
  GuideStatus,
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
import type { D1Database, KVNamespace, R2Bucket } from './types';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function formatSearchEntityMeta(entityType: SearchResult['entity_type']): string {
  switch (entityType) {
    case 'food':
      return 'Thực phẩm';
    case 'herb':
      return 'Dược thảo';
    case 'recipe':
      return 'Công thức món ăn';
    case 'condition':
      return 'Phòng bệnh chủ động';
    case 'article':
      return 'Bài viết chuyên đề';
    case 'knowledge':
      return 'Tri thức y văn';
    default:
      return String(entityType);
  }
}

function normalizeNutrition(raw: unknown): Food['nutrition'] {
  const parsed = safeJsonParse<Record<string, unknown>>(raw, {});
  const keyNutrients = Array.isArray(parsed.key_nutrients)
    ? parsed.key_nutrients.map((x) => String(x)).filter(Boolean)
    : [
        typeof parsed.note === 'string' ? parsed.note : '',
        typeof parsed.energy_basis === 'string' ? `Cơ sở tính: ${parsed.energy_basis}` : '',
      ].filter(Boolean);

  return {
    calories_kcal: typeof parsed.calories_kcal === 'number' ? parsed.calories_kcal : undefined,
    fiber_g: typeof parsed.fiber_g === 'number' ? parsed.fiber_g : undefined,
    protein_g: typeof parsed.protein_g === 'number' ? parsed.protein_g : undefined,
    key_nutrients: keyNutrients,
  };
}

function normalizeIngredients(raw: unknown): Recipe['ingredients'] {
  const parsed = safeJsonParse<unknown[]>(raw, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.map((item) => {
    if (typeof item === 'string') {
      return { name: item, amount: '', role: '' };
    }
    const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    return {
      food_slug: obj.food_slug ? String(obj.food_slug) : undefined,
      name: String(obj.name ?? ''),
      amount: String(obj.amount ?? ''),
      role: String(obj.role ?? ''),
    };
  });
}

export class KvCacheStore implements CacheStore {
  constructor(private readonly kv: KVNamespace) {}

  async get<T>(key: string): Promise<T | null> {
    const val = await this.kv.get(key, 'json');
    return (val as T) ?? null;
  }

  async set<T>(key: string, value: T, ttlSeconds = 120): Promise<void> {
    await this.kv.put(key, JSON.stringify(value), { expirationTtl: ttlSeconds });
  }

  async invalidatePrefix(prefix: string): Promise<void> {
    const listed = await this.kv.list({ prefix });
    await Promise.all(listed.keys.map((k) => this.kv.delete(k.name)));
  }
}

export class D1Repository implements Repository {
  constructor(
    private readonly db: D1Database,
    private readonly mediaBucket?: R2Bucket
  ) {}

  private async reindexEntity(
    entityType: SearchResult['entity_type'],
    entityId: string,
    slug: string,
    title: string,
    body: string
  ): Promise<void> {
    await this.db
      .prepare('DELETE FROM search_index_fts WHERE entity_type = ? AND entity_id = ?')
      .bind(entityType, entityId)
      .run();

    await this.db
      .prepare(
        'INSERT INTO search_index_fts (entity_type, entity_id, slug, title, body, body_ascii) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .bind(entityType, entityId, slug, title, body, toAsciiFold(`${title} ${body}`))
      .run();
  }

  async listSources(): Promise<Source[]> {
    const res = await this.db.prepare('SELECT * FROM sources ORDER BY created_at DESC').all<Source>();
    return res.results;
  }

  async getSourceById(id: string): Promise<Source | null> {
    return this.db.prepare('SELECT * FROM sources WHERE id = ?').bind(id).first<Source>();
  }

  async listKnowledgeUnits(filter?: { layer?: KnowledgeLayer; masterSlug?: string }): Promise<KnowledgeUnit[]> {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (filter?.layer) {
      clauses.push('layer = ?');
      params.push(filter.layer);
    }
    if (filter?.masterSlug) {
      clauses.push('master_slug = ?');
      params.push(filter.masterSlug);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const res = await this.db
      .prepare(`SELECT * FROM knowledge_units ${where} ORDER BY created_at DESC`)
      .bind(...params)
      .all<KnowledgeUnit>();
    return res.results;
  }

  async listMasters(): Promise<ClassicalMaster[]> {
    return [...SEED_MASTERS].sort((a, b) => a.order_index - b.order_index);
  }

  async getMasterBySlug(slug: string): Promise<ClassicalMaster | null> {
    return SEED_MASTERS.find((m) => m.slug === slug) ?? null;
  }

  private mapFood(row: Record<string, unknown>): Food {
    return {
      id: String(row.id),
      slug: String(row.slug),
      name: String(row.name),
      scientific_name: String(row.scientific_name ?? ''),
      category: String(row.category),
      yin_yang_score: Number(row.yin_yang_score),
      nature: row.nature as Food['nature'],
      flavors: String(row.flavors ?? ''),
      five_element: row.five_element as Food['five_element'],
      organs: String(row.organs ?? ''),
      season: String(row.season ?? ''),
      nutrition: normalizeNutrition(row.nutrition_json),
      cautions: String(row.cautions ?? ''),
      modern_evidence_note: String(row.modern_evidence_note ?? ''),
      source_id: String(row.source_id ?? ''),
      reviewed_by: String(row.reviewed_by ?? ''),
      reviewed_at: String(row.reviewed_at ?? ''),
      created_at: String(row.created_at ?? ''),
      updated_at: String(row.updated_at ?? ''),
    };
  }

  async listFoods(filter?: { category?: string; element?: string; season?: string; nature?: string }): Promise<Food[]> {
    const res = await this.db.prepare('SELECT * FROM foods ORDER BY created_at DESC').all();
    return res.results.map((r) => this.mapFood(r)).filter((f) => {
      if (filter?.category && toAsciiFold(f.category) !== toAsciiFold(filter.category)) return false;
      if (filter?.element && toAsciiFold(f.five_element) !== toAsciiFold(filter.element)) return false;
      if (filter?.nature && toAsciiFold(f.nature) !== toAsciiFold(filter.nature)) return false;
      if (filter?.season && !toAsciiFold(f.season).includes(toAsciiFold(filter.season))) return false;
      return true;
    });
  }

  async getFoodBySlug(slug: string): Promise<Food | null> {
    const row = await this.db.prepare('SELECT * FROM foods WHERE slug = ?').bind(slug).first();
    return row ? this.mapFood(row) : null;
  }

  private mapHerb(row: Record<string, unknown>): Herb {
    return {
      ...this.mapFood(row),
      risk_level: row.risk_level as Herb['risk_level'],
      contraindications: String(row.contraindications ?? ''),
      drug_interactions: String(row.drug_interactions ?? ''),
      max_dose_note: String(row.max_dose_note ?? ''),
    };
  }

  async listHerbs(filter?: { riskLevel?: string; element?: string }): Promise<Herb[]> {
    const res = await this.db.prepare('SELECT * FROM herbs ORDER BY created_at DESC').all();
    return res.results.map((r) => this.mapHerb(r)).filter((h) => {
      if (filter?.riskLevel && h.risk_level !== filter.riskLevel) return false;
      if (filter?.element && toAsciiFold(h.five_element) !== toAsciiFold(filter.element)) return false;
      return true;
    });
  }

  async getHerbBySlug(slug: string): Promise<Herb | null> {
    const row = await this.db.prepare('SELECT * FROM herbs WHERE slug = ?').bind(slug).first();
    return row ? this.mapHerb(row) : null;
  }

  private mapRecipe(row: Record<string, unknown>): Recipe {
    return {
      id: String(row.id),
      slug: String(row.slug),
      name: String(row.name),
      servings: Number(row.servings ?? 2),
      prep_time_minutes: Number(row.prep_time_minutes ?? 30),
      ingredients: normalizeIngredients(row.ingredients_json),
      steps: safeJsonParse(row.steps_json, []),
      yin_yang_note: String(row.yin_yang_note ?? ''),
      five_element_balance: String(row.five_element_balance ?? ''),
      cooking_method: String(row.cooking_method ?? ''),
      who_should_avoid: String(row.who_should_avoid ?? ''),
      season: String(row.season ?? ''),
      target_organs: String(row.target_organs ?? ''),
      health_goal: String(row.health_goal ?? ''),
      modern_evidence_note: String(row.modern_evidence_note ?? ''),
      source_id: String(row.source_id ?? ''),
      reviewed_by: String(row.reviewed_by ?? ''),
      reviewed_at: String(row.reviewed_at ?? ''),
      created_at: String(row.created_at ?? ''),
      updated_at: String(row.updated_at ?? ''),
    };
  }

  async listRecipes(filter?: { season?: string; organ?: string; goal?: string; avoid?: string }): Promise<Recipe[]> {
    const res = await this.db.prepare('SELECT * FROM recipes ORDER BY created_at DESC').all();
    return res.results.map((r) => this.mapRecipe(r)).filter((r) => {
      if (filter?.season && !toAsciiFold(r.season).includes(toAsciiFold(filter.season))) return false;
      if (filter?.organ && !toAsciiFold(r.target_organs).includes(toAsciiFold(filter.organ))) return false;
      if (filter?.goal && !toAsciiFold(r.health_goal).includes(toAsciiFold(filter.goal))) return false;
      if (filter?.avoid && toAsciiFold(r.who_should_avoid).includes(toAsciiFold(filter.avoid))) return false;
      return true;
    });
  }

  async getRecipeBySlug(slug: string): Promise<Recipe | null> {
    const row = await this.db.prepare('SELECT * FROM recipes WHERE slug = ?').bind(slug).first();
    return row ? this.mapRecipe(row) : null;
  }

  async listConditions(): Promise<Condition[]> {
    const res = await this.db.prepare('SELECT * FROM conditions ORDER BY created_at DESC').all<Condition>();
    return res.results;
  }

  async getConditionBySlug(slug: string): Promise<Condition | null> {
    return this.db.prepare('SELECT * FROM conditions WHERE slug = ?').bind(slug).first<Condition>();
  }

  private async hydrateArticle(row: Record<string, unknown>): Promise<Article> {
    const srcRes = await this.db
      .prepare('SELECT source_id FROM article_sources WHERE article_id = ?')
      .bind(row.id)
      .all<{ source_id: string }>();

    return {
      id: String(row.id),
      slug: String(row.slug),
      title: String(row.title),
      excerpt: String(row.excerpt ?? ''),
      condition_slug: String(row.condition_slug ?? ''),
      classic_section: String(row.classic_section ?? ''),
      practice_section: String(row.practice_section ?? ''),
      modern_section: String(row.modern_section ?? ''),
      red_flags: String(row.red_flags ?? ''),
      status: row.status as ArticleStatus,
      ymyl_check_passed: Boolean(row.ymyl_check_passed),
      ymyl_violations: safeJsonParse(row.ymyl_violations_json, []),
      source_ids: srcRes.results.map((r) => r.source_id),
      reviewed_by: String(row.reviewed_by ?? ''),
      reviewed_at: String(row.reviewed_at ?? ''),
      created_at: String(row.created_at ?? ''),
      updated_at: String(row.updated_at ?? ''),
    };
  }

  async listArticles(filter?: { status?: ArticleStatus; includeUnpublished?: boolean; conditionSlug?: string }): Promise<Article[]> {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (filter?.status) {
      clauses.push('status = ?');
      params.push(filter.status);
    } else if (!filter?.includeUnpublished) {
      clauses.push("status = 'published'");
    }
    if (filter?.conditionSlug) {
      clauses.push('condition_slug = ?');
      params.push(filter.conditionSlug);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const res = await this.db
      .prepare(`SELECT * FROM articles ${where} ORDER BY updated_at DESC`)
      .bind(...params)
      .all();
    return Promise.all(res.results.map((r) => this.hydrateArticle(r)));
  }

  async getArticleBySlug(slug: string, includeUnpublished = false): Promise<Article | null> {
    const sql = includeUnpublished
      ? 'SELECT * FROM articles WHERE slug = ?'
      : "SELECT * FROM articles WHERE slug = ? AND status = 'published'";
    const row = await this.db.prepare(sql).bind(slug).first();
    return row ? this.hydrateArticle(row) : null;
  }

  async getArticleById(id: string): Promise<Article | null> {
    const row = await this.db.prepare('SELECT * FROM articles WHERE id = ?').bind(id).first();
    return row ? this.hydrateArticle(row) : null;
  }

  async search(query: string, limit = 25): Promise<SearchResult[]> {
    const folded = toAsciiFold(query)
      .replace(/["'*():]/g, ' ')
      .trim();
    if (!folded) return [];
    const ftsQuery = folded
      .split(/\s+/)
      .filter(Boolean)
      .map((t) => `${t}*`)
      .join(' ');

    const res = await this.db
      .prepare(
        `SELECT entity_type, entity_id, slug, title, substr(body, 1, 170) AS snippet
         FROM search_index_fts
         WHERE search_index_fts MATCH ?
         LIMIT ?`
      )
      .bind(ftsQuery, limit)
      .all<{
        entity_type: SearchResult['entity_type'];
        entity_id: string;
        slug: string;
        title: string;
        snippet: string;
      }>();

    return res.results.map((r) => ({
      ...r,
      meta: formatSearchEntityMeta(r.entity_type),
    }));
  }

  async reindexAll(): Promise<{ indexed: number }> {
    await this.db.prepare('DELETE FROM search_index_fts').run();
    let indexed = 0;

    const foods = await this.listFoods();
    for (const f of foods) {
      await this.reindexEntity('food', f.id, f.slug, f.name, `${f.category} ${f.nature} ${f.five_element} ${f.organs} ${f.modern_evidence_note}`);
      indexed++;
    }
    const herbs = await this.listHerbs();
    for (const h of herbs) {
      await this.reindexEntity('herb', h.id, h.slug, h.name, `${h.contraindications} ${h.drug_interactions} ${h.modern_evidence_note}`);
      indexed++;
    }
    const recipes = await this.listRecipes();
    for (const r of recipes) {
      await this.reindexEntity('recipe', r.id, r.slug, r.name, `${r.health_goal} ${r.season} ${r.yin_yang_note} ${r.modern_evidence_note}`);
      indexed++;
    }
    const conditions = await this.listConditions();
    for (const c of conditions) {
      const condBody = [c.summary, c.evidence_summary, c.diet_principles, c.classic_view, c.practice_view]
        .filter(Boolean)
        .join(' ');
      await this.reindexEntity('condition', c.id, c.slug, c.name, condBody);
      indexed++;
    }
    const articles = await this.listArticles({ status: 'published' });
    for (const a of articles) {
      await this.reindexEntity('article', a.id, a.slug, a.title, `${a.excerpt} ${a.classic_section} ${a.practice_section} ${a.modern_section}`);
      indexed++;
    }
    const units = await this.listKnowledgeUnits();
    for (const ku of units) {
      await this.reindexEntity('knowledge', ku.id, ku.master_slug || ku.id, ku.title, `${ku.summary} ${ku.location}`);
      indexed++;
    }
    return { indexed };
  }

  async listSeoMetadata(): Promise<SeoMetadata[]> {
    const res = await this.db.prepare('SELECT * FROM seo_geo_metadata ORDER BY path ASC').all();
    return res.results.map((r) => ({
      path: String(r.path),
      title: String(r.title),
      description: String(r.description),
      canonical_url: String(r.canonical_url ?? ''),
      noindex: Boolean(r.noindex),
      schema_type: String(r.schema_type ?? 'WebPage'),
      updated_at: String(r.updated_at ?? ''),
    }));
  }

  async getSeoMetadata(path: string): Promise<SeoMetadata | null> {
    const r = await this.db.prepare('SELECT * FROM seo_geo_metadata WHERE path = ?').bind(path).first();
    if (!r) return null;
    return {
      path: String(r.path),
      title: String(r.title),
      description: String(r.description),
      canonical_url: String(r.canonical_url ?? ''),
      noindex: Boolean(r.noindex),
      schema_type: String(r.schema_type ?? 'WebPage'),
      updated_at: String(r.updated_at ?? ''),
    };
  }

  async upsertSeoMetadata(meta: Omit<SeoMetadata, 'updated_at'>): Promise<SeoMetadata> {
    const now = new Date().toISOString();
    const existing = await this.getSeoMetadata(meta.path);
    if (existing) {
      await this.db
        .prepare(
          'UPDATE seo_geo_metadata SET title = ?, description = ?, canonical_url = ?, noindex = ?, schema_type = ?, updated_at = ? WHERE path = ?'
        )
        .bind(meta.title, meta.description, meta.canonical_url, meta.noindex ? 1 : 0, meta.schema_type, now, meta.path)
        .run();
    } else {
      await this.db
        .prepare(
          'INSERT INTO seo_geo_metadata (path, title, description, canonical_url, noindex, schema_type, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        )
        .bind(meta.path, meta.title, meta.description, meta.canonical_url, meta.noindex ? 1 : 0, meta.schema_type, now)
        .run();
    }
    return { ...meta, updated_at: now };
  }

  async listQuizQuestions(): Promise<QuizQuestion[]> {
    const res = await this.db.prepare('SELECT * FROM quiz_questions ORDER BY order_index ASC').all();
    if (!res.results.length) return SEED_QUIZ_QUESTIONS;
    return res.results.map((r) => ({
      id: String(r.id),
      order_index: Number(r.order_index),
      prompt: String(r.prompt),
      options: safeJsonParse(r.options_json, []),
    }));
  }

  async saveQuizResult(record: Omit<QuizResultRecord, 'id' | 'created_at'>): Promise<QuizResultRecord> {
    const id = makeId('qr');
    const created_at = new Date().toISOString();
    await this.db
      .prepare('INSERT INTO quiz_results (id, tendency, score_yin_yang, created_at) VALUES (?, ?, ?, ?)')
      .bind(id, record.tendency, record.score_yin_yang, created_at)
      .run();
    return { id, ...record, created_at };
  }

  async createSource(input: Omit<Source, 'id' | 'created_at' | 'updated_at'>): Promise<Source> {
    const id = makeId('src');
    const now = new Date().toISOString();
    await this.db
      .prepare(
        'INSERT INTO sources (id, type, title, author, year, era, licence_status, notes, url, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(id, input.type, input.title, input.author, input.year, input.era, input.licence_status, input.notes, input.url, now, now)
      .run();
    return { id, ...input, created_at: now, updated_at: now };
  }

  async createKnowledgeUnit(input: Omit<KnowledgeUnit, 'id' | 'created_at' | 'updated_at'>): Promise<KnowledgeUnit> {
    const id = makeId('ku');
    const now = new Date().toISOString();
    await this.db
      .prepare(
        'INSERT INTO knowledge_units (id, title, summary, layer, source_id, location, master_slug, reviewed_by, reviewed_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(id, input.title, input.summary, input.layer, input.source_id, input.location, input.master_slug, input.reviewed_by, input.reviewed_at, now, now)
      .run();
    await this.reindexEntity('knowledge', id, input.master_slug || id, input.title, `${input.summary} ${input.location}`);
    return { id, ...input, created_at: now, updated_at: now };
  }

  async createFood(input: Omit<Food, 'id' | 'created_at' | 'updated_at'>): Promise<Food> {
    const id = makeId('food');
    const now = new Date().toISOString();
    await this.db
      .prepare(
        `INSERT INTO foods (id, slug, name, scientific_name, category, yin_yang_score, nature, flavors, five_element, organs, season, nutrition_json, cautions, modern_evidence_note, source_id, reviewed_by, reviewed_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        input.slug,
        input.name,
        input.scientific_name,
        input.category,
        input.yin_yang_score,
        input.nature,
        input.flavors,
        input.five_element,
        input.organs,
        input.season,
        JSON.stringify(input.nutrition),
        input.cautions,
        input.modern_evidence_note,
        input.source_id || null,
        input.reviewed_by,
        input.reviewed_at,
        now,
        now
      )
      .run();
    await this.reindexEntity('food', id, input.slug, input.name, `${input.category} ${input.nature} ${input.modern_evidence_note}`);
    return { id, ...input, created_at: now, updated_at: now };
  }

  async createHerb(input: Omit<Herb, 'id' | 'created_at' | 'updated_at'>): Promise<Herb> {
    const id = makeId('herb');
    const now = new Date().toISOString();
    await this.db
      .prepare(
        `INSERT INTO herbs (id, slug, name, scientific_name, category, yin_yang_score, nature, flavors, five_element, organs, season, nutrition_json, cautions, modern_evidence_note, risk_level, contraindications, drug_interactions, max_dose_note, source_id, reviewed_by, reviewed_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        input.slug,
        input.name,
        input.scientific_name,
        input.category,
        input.yin_yang_score,
        input.nature,
        input.flavors,
        input.five_element,
        input.organs,
        input.season,
        JSON.stringify(input.nutrition),
        input.cautions,
        input.modern_evidence_note,
        input.risk_level,
        input.contraindications,
        input.drug_interactions,
        input.max_dose_note,
        input.source_id || null,
        input.reviewed_by,
        input.reviewed_at,
        now,
        now
      )
      .run();
    await this.reindexEntity('herb', id, input.slug, input.name, `${input.contraindications} ${input.drug_interactions}`);
    return { id, ...input, created_at: now, updated_at: now };
  }

  async createRecipe(input: Omit<Recipe, 'id' | 'created_at' | 'updated_at'>): Promise<Recipe> {
    const id = makeId('rec');
    const now = new Date().toISOString();
    await this.db
      .prepare(
        `INSERT INTO recipes (id, slug, name, servings, prep_time_minutes, ingredients_json, steps_json, yin_yang_note, five_element_balance, cooking_method, who_should_avoid, season, target_organs, health_goal, modern_evidence_note, source_id, reviewed_by, reviewed_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        input.slug,
        input.name,
        input.servings,
        input.prep_time_minutes,
        JSON.stringify(input.ingredients),
        JSON.stringify(input.steps),
        input.yin_yang_note,
        input.five_element_balance,
        input.cooking_method,
        input.who_should_avoid,
        input.season,
        input.target_organs,
        input.health_goal,
        input.modern_evidence_note,
        input.source_id,
        input.reviewed_by,
        input.reviewed_at,
        now,
        now
      )
      .run();
    await this.reindexEntity('recipe', id, input.slug, input.name, `${input.health_goal} ${input.yin_yang_note}`);
    return { id, ...input, created_at: now, updated_at: now };
  }

  async createCondition(input: Omit<Condition, 'id' | 'created_at' | 'updated_at'>): Promise<Condition> {
    const id = makeId('cond');
    const now = new Date().toISOString();
    await this.db
      .prepare(
        `INSERT INTO conditions (id, slug, name, summary, evidence_summary, diet_principles, red_flags, classic_view, practice_view, source_id, reviewed_by, reviewed_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        input.slug,
        input.name,
        input.summary,
        input.evidence_summary,
        input.diet_principles,
        input.red_flags,
        input.classic_view,
        input.practice_view,
        input.source_id || null,
        input.reviewed_by,
        input.reviewed_at,
        now,
        now
      )
      .run();
    const condBody = [input.summary, input.evidence_summary, input.diet_principles, input.classic_view, input.practice_view]
      .filter(Boolean)
      .join(' ');
    await this.reindexEntity('condition', id, input.slug, input.name, condBody);
    return { id, ...input, created_at: now, updated_at: now };
  }

  async createArticle(input: Omit<Article, 'id' | 'created_at' | 'updated_at'>): Promise<Article> {
    const id = makeId('art');
    const now = new Date().toISOString();
    await this.db
      .prepare(
        `INSERT INTO articles (id, slug, title, excerpt, condition_slug, classic_section, practice_section, modern_section, red_flags, status, ymyl_check_passed, ymyl_violations_json, reviewed_by, reviewed_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        input.slug,
        input.title,
        input.excerpt,
        input.condition_slug,
        input.classic_section,
        input.practice_section,
        input.modern_section,
        input.red_flags,
        input.status,
        input.ymyl_check_passed ? 1 : 0,
        JSON.stringify(input.ymyl_violations),
        input.reviewed_by,
        input.reviewed_at,
        now,
        now
      )
      .run();

    for (const srcId of input.source_ids) {
      await this.db
        .prepare('INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES (?, ?)')
        .bind(id, srcId)
        .run();
    }

    if (input.status === 'published') {
      await this.reindexEntity('article', id, input.slug, input.title, `${input.excerpt} ${input.classic_section} ${input.modern_section}`);
    }
    return { id, ...input, created_at: now, updated_at: now };
  }

  async updateArticle(id: string, patch: Partial<Article>): Promise<Article> {
    const current = await this.getArticleById(id);
    if (!current) throw new NotFoundError('Không tìm thấy bài viết.');
    const merged: Article = { ...current, ...patch, id: current.id, updated_at: new Date().toISOString() };
    await this.db
      .prepare(
        `UPDATE articles SET title = ?, excerpt = ?, classic_section = ?, practice_section = ?, modern_section = ?, red_flags = ?, status = ?, ymyl_check_passed = ?, ymyl_violations_json = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ?
         WHERE id = ?`
      )
      .bind(
        merged.title,
        merged.excerpt,
        merged.classic_section,
        merged.practice_section,
        merged.modern_section,
        merged.red_flags,
        merged.status,
        merged.ymyl_check_passed ? 1 : 0,
        JSON.stringify(merged.ymyl_violations),
        merged.reviewed_by,
        merged.reviewed_at,
        merged.updated_at,
        id
      )
      .run();

    if (merged.status === 'published') {
      await this.reindexEntity('article', merged.id, merged.slug, merged.title, `${merged.excerpt} ${merged.classic_section} ${merged.modern_section}`);
    } else {
      await this.db.prepare('DELETE FROM search_index_fts WHERE entity_type = ? AND entity_id = ?').bind('article', id).run();
    }
    return merged;
  }

  async addAuditLog(entry: Omit<AuditLog, 'id' | 'created_at'>): Promise<AuditLog> {
    const id = makeId('audit');
    const created_at = new Date().toISOString();
    await this.db
      .prepare('INSERT INTO cms_audit_logs (id, actor, action, entity_type, entity_id, detail_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(id, entry.actor, entry.action, entry.entity_type, entry.entity_id, JSON.stringify(entry.detail), created_at)
      .run();
    return { id, ...entry, created_at };
  }

  async listAuditLogs(limit = 100): Promise<AuditLog[]> {
    const res = await this.db
      .prepare('SELECT * FROM cms_audit_logs ORDER BY created_at DESC LIMIT ?')
      .bind(limit)
      .all();
    return res.results.map((r) => ({
      id: String(r.id),
      actor: String(r.actor),
      action: String(r.action),
      entity_type: String(r.entity_type),
      entity_id: String(r.entity_id),
      detail: safeJsonParse(r.detail_json, {}),
      created_at: String(r.created_at),
    }));
  }

  async createAiJob(input: { topic: string; knowledge_unit_ids: string[] }): Promise<AiJob> {
    const id = makeId('aijob');
    const now = new Date().toISOString();
    await this.db
      .prepare(
        'INSERT INTO ai_jobs (id, topic, knowledge_unit_ids_json, status, error_message, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(id, input.topic, JSON.stringify(input.knowledge_unit_ids), 'running', '', now, now)
      .run();
    return {
      id,
      topic: input.topic,
      knowledge_unit_ids: input.knowledge_unit_ids,
      status: 'running',
      error_message: '',
      steps: [],
      created_at: now,
      updated_at: now,
    };
  }

  async updateAiJob(id: string, patch: Partial<AiJob>): Promise<AiJob> {
    const now = new Date().toISOString();
    await this.db
      .prepare('UPDATE ai_jobs SET status = COALESCE(?, status), article_id = COALESCE(?, article_id), error_message = COALESCE(?, error_message), updated_at = ? WHERE id = ?')
      .bind(patch.status ?? null, patch.article_id ?? null, patch.error_message ?? null, now, id)
      .run();
    const jobs = await this.listAiJobs(50);
    const found = jobs.find((j) => j.id === id);
    if (!found) throw new NotFoundError('Không tìm thấy tác vụ AI.');
    return found;
  }

  async appendAiJobStep(jobId: string, step: Omit<AiJobStepLog, 'id' | 'job_id' | 'created_at'>): Promise<AiJobStepLog> {
    const id = makeId('step');
    const created_at = new Date().toISOString();
    await this.db
      .prepare('INSERT INTO ai_job_step_logs (id, job_id, step_name, status, message, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(id, jobId, step.step_name, step.status, step.message, created_at)
      .run();
    return { id, job_id: jobId, ...step, created_at };
  }

  async listAiJobs(limit = 50): Promise<AiJob[]> {
    const res = await this.db.prepare('SELECT * FROM ai_jobs ORDER BY created_at DESC LIMIT ?').bind(limit).all();
    const jobs: AiJob[] = [];
    for (const r of res.results) {
      const stepsRes = await this.db
        .prepare('SELECT * FROM ai_job_step_logs WHERE job_id = ? ORDER BY created_at ASC')
        .bind(r.id)
        .all<AiJobStepLog>();
      jobs.push({
        id: String(r.id),
        topic: String(r.topic),
        knowledge_unit_ids: safeJsonParse(r.knowledge_unit_ids_json, []),
        status: r.status as AiJob['status'],
        article_id: r.article_id ? String(r.article_id) : undefined,
        error_message: String(r.error_message ?? ''),
        steps: stepsRes.results,
        created_at: String(r.created_at),
        updated_at: String(r.updated_at),
      });
    }
    return jobs;
  }

  async countTodayAiJobs(): Promise<number> {
    const todayPrefix = `${new Date().toISOString().slice(0, 10)}%`;
    const row = await this.db
      .prepare('SELECT COUNT(*) AS cnt FROM ai_jobs WHERE created_at LIKE ?')
      .bind(todayPrefix)
      .first<{ cnt: number }>();
    return Number(row?.cnt ?? 0);
  }

  async failStaleAiJobs(maxAgeMinutes: number): Promise<number> {
    const cutoff = new Date(Date.now() - maxAgeMinutes * 60 * 1000).toISOString();
    const stale = await this.db
      .prepare("SELECT id FROM ai_jobs WHERE status IN ('queued', 'running') AND updated_at < ?")
      .bind(cutoff)
      .all<{ id: string }>();

    for (const row of stale.results) {
      await this.db
        .prepare("UPDATE ai_jobs SET status = 'failed', error_message = ?, updated_at = ? WHERE id = ?")
        .bind(`Tác vụ vượt quá thời gian xử lý (${maxAgeMinutes} phút).`, new Date().toISOString(), row.id)
        .run();
    }
    return stale.results.length;
  }

  async saveMediaAsset(asset: Omit<MediaAsset, 'id' | 'created_at'>, bytes: Uint8Array): Promise<MediaAsset> {
    const id = makeId('media');
    const created_at = new Date().toISOString();
    if (this.mediaBucket) {
      await this.mediaBucket.put(asset.r2_key, bytes, { httpMetadata: { contentType: asset.mime_type } });
    }
    await this.db
      .prepare('INSERT INTO media_assets (id, filename, mime_type, size_bytes, r2_key, alt_text, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(id, asset.filename, asset.mime_type, asset.size_bytes, asset.r2_key, asset.alt_text, created_at)
      .run();
    return { id, ...asset, created_at };
  }

  async listMediaAssets(): Promise<MediaAsset[]> {
    const res = await this.db.prepare('SELECT * FROM media_assets ORDER BY created_at DESC').all<MediaAsset>();
    return res.results;
  }

  async getMediaAssetBytes(id: string): Promise<{ asset: MediaAsset; bytes: Uint8Array } | null> {
    const asset = await this.db.prepare('SELECT * FROM media_assets WHERE id = ?').bind(id).first<MediaAsset>();
    if (!asset || !this.mediaBucket) return null;
    const obj = await this.mediaBucket.get(asset.r2_key);
    if (!obj) return null;
    return { asset, bytes: new Uint8Array(await obj.arrayBuffer()) };
  }

  async exportBackupData(): Promise<BackupExportPayload> {
    const [sources, knowledge_units, foods, herbs, recipes, conditions, articles, seo_metadata] = await Promise.all([
      this.listSources(),
      this.listKnowledgeUnits(),
      this.listFoods(),
      this.listHerbs(),
      this.listRecipes(),
      this.listConditions(),
      this.listArticles({ includeUnpublished: true }),
      this.listSeoMetadata(),
    ]);
    return {
      exported_at: new Date().toISOString(),
      schema_version: '0001_init',
      sources,
      knowledge_units,
      foods,
      herbs,
      recipes,
      conditions,
      articles,
      seo_metadata,
    };
  }

  async createSnapshot(label: string): Promise<BackupSnapshotMeta> {
    const payload = await this.exportBackupData();
    const id = makeId('d1snap');
    const created_at = payload.exported_at;
    if (this.mediaBucket) {
      await this.mediaBucket.put(`backups/${id}.json`, new TextEncoder().encode(JSON.stringify(payload)), {
        httpMetadata: { contentType: 'application/json' },
      });
    }
    return {
      id,
      label: label.trim() || 'Bản sao lưu D1',
      created_at,
      counts: {
        sources: payload.sources.length,
        knowledge_units: payload.knowledge_units.length,
        foods: payload.foods.length,
        herbs: payload.herbs.length,
        recipes: payload.recipes.length,
        conditions: payload.conditions.length,
        articles: payload.articles.length,
      },
    };
  }

  async listSnapshots(): Promise<BackupSnapshotMeta[]> {
    return [];
  }

  async restoreSnapshot(_id: string): Promise<{ restored: BackupSnapshotMeta; indexed: number }> {
    throw new NotFoundError(
      'Trên Cloudflare D1 production, hãy chạy scripts/d1-backup-rollback.sh hoặc wrangler d1 time-travel restore để khôi phục an toàn.'
    );
  }

  private mapGuide(row: Record<string, unknown>): Guide {
    return {
      id: String(row.id),
      slug: String(row.slug),
      title: String(row.title),
      subtitle: String(row.subtitle ?? ''),
      condition_slug: String(row.condition_slug ?? ''),
      audience: String(row.audience ?? ''),
      intro_markdown: String(row.intro_markdown ?? ''),
      kitchen_checklist: safeJsonParse<string[]>(row.kitchen_checklist_json, []),
      rules: safeJsonParse<GuideRules>(row.rules_json, {}),
      who_should_avoid: String(row.who_should_avoid ?? ''),
      disclaimer: String(row.disclaimer ?? ''),
      status: (row.status as GuideStatus) || 'published',
      version_tag: String(row.version_tag ?? 'v1.0.0'),
      last_content_hash: String(row.last_content_hash ?? ''),
      last_compiled_at: String(row.last_compiled_at ?? ''),
      download_count: Number(row.download_count ?? 0),
      reviewed_by: String(row.reviewed_by ?? ''),
      reviewed_at: String(row.reviewed_at ?? ''),
      created_at: String(row.created_at ?? ''),
      updated_at: String(row.updated_at ?? ''),
    };
  }

  async listGuides(filter?: { includeDrafts?: boolean }): Promise<Guide[]> {
    const sql = filter?.includeDrafts
      ? 'SELECT * FROM guides ORDER BY created_at ASC'
      : "SELECT * FROM guides WHERE status = 'published' ORDER BY created_at ASC";
    const res = await this.db.prepare(sql).all();
    return res.results.map((r) => this.mapGuide(r));
  }

  async getGuideBySlug(slug: string, includeDrafts = false): Promise<Guide | null> {
    const sql = includeDrafts
      ? 'SELECT * FROM guides WHERE slug = ?'
      : "SELECT * FROM guides WHERE slug = ? AND status = 'published'";
    const row = await this.db.prepare(sql).bind(slug).first();
    return row ? this.mapGuide(row) : null;
  }

  async getGuideById(id: string): Promise<Guide | null> {
    const row = await this.db.prepare('SELECT * FROM guides WHERE id = ?').bind(id).first();
    return row ? this.mapGuide(row) : null;
  }

  async updateGuide(id: string, patch: Partial<Guide>): Promise<Guide> {
    const current = await this.getGuideById(id);
    if (!current) throw new NotFoundError('Không tìm thấy tài liệu cẩm nang.');
    const merged: Guide = {
      ...current,
      ...patch,
      id: current.id,
      slug: current.slug,
      updated_at: new Date().toISOString(),
    };
    await this.db
      .prepare(
        `UPDATE guides
         SET title = ?, subtitle = ?, condition_slug = ?, audience = ?, intro_markdown = ?,
             kitchen_checklist_json = ?, rules_json = ?, who_should_avoid = ?, disclaimer = ?,
             status = ?, version_tag = ?, last_content_hash = ?, last_compiled_at = ?,
             reviewed_by = ?, reviewed_at = ?, updated_at = ?
         WHERE id = ?`
      )
      .bind(
        merged.title,
        merged.subtitle,
        merged.condition_slug,
        merged.audience,
        merged.intro_markdown,
        JSON.stringify(merged.kitchen_checklist),
        JSON.stringify(merged.rules),
        merged.who_should_avoid,
        merged.disclaimer,
        merged.status,
        merged.version_tag,
        merged.last_content_hash,
        merged.last_compiled_at,
        merged.reviewed_by,
        merged.reviewed_at,
        merged.updated_at,
        id
      )
      .run();
    return merged;
  }

  async incrementGuideDownloadCount(slug: string): Promise<void> {
    await this.db
      .prepare('UPDATE guides SET download_count = download_count + 1 WHERE slug = ?')
      .bind(slug)
      .run();
  }

  async recordGuideSnapshot(snapshot: Omit<GuideSnapshot, 'id' | 'created_at'>): Promise<void> {
    const id = makeId('gsnap');
    const createdAt = new Date().toISOString();
    await this.db
      .prepare(
        `INSERT OR IGNORE INTO guide_snapshots
         (id, guide_id, content_hash, version_tag, article_count, recipe_count, food_count, ku_count, r2_pdf_key, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        snapshot.guide_id,
        snapshot.content_hash,
        snapshot.version_tag,
        snapshot.article_count,
        snapshot.recipe_count,
        snapshot.food_count,
        snapshot.ku_count,
        snapshot.r2_pdf_key,
        createdAt
      )
      .run();
  }
}
