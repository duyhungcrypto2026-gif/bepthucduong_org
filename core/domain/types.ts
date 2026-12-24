export type SourceType = 'classic' | 'modern_book' | 'journal' | 'web';
export type LicenceStatus = 'public_domain' | 'licensed' | 'copyrighted' | 'unknown';
export type KnowledgeLayer = 'classic' | 'practice' | 'modern';
export type FoodNature = 'hàn' | 'lương' | 'bình' | 'ôn' | 'nhiệt';
export type FiveElement = 'mộc' | 'hỏa' | 'thổ' | 'kim' | 'thủy';
export type RiskLevel = 'low' | 'moderate' | 'high';
export type ArticleStatus = 'draft' | 'review' | 'published';
export type GuideStatus = 'draft' | 'published';

export interface Source {
  id: string;
  type: SourceType;
  title: string;
  author: string;
  year: string;
  era: string;
  licence_status: LicenceStatus;
  notes: string;
  url: string;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeUnit {
  id: string;
  title: string;
  summary: string;
  layer: KnowledgeLayer;
  source_id: string;
  location: string;
  master_slug: string;
  reviewed_by: string;
  reviewed_at: string;
  created_at: string;
  updated_at: string;
}

export interface ClassicalMaster {
  slug: string;
  name: string;
  courtesy_name: string;
  era: string;
  years: string;
  origin: string;
  order_index: number;
  summary: string;
  key_works: string[];
  core_ideas: string[];
  caution_note?: string;
  source_ids: string[];
}

export interface NutritionInfo {
  calories_kcal?: number;
  fiber_g?: number;
  protein_g?: number;
  key_nutrients: string[];
}

export interface Food {
  id: string;
  slug: string;
  name: string;
  scientific_name: string;
  category: string;
  yin_yang_score: number; // -5 (strongly Yin) to +5 (strongly Yang)
  nature: FoodNature;
  flavors: string;
  five_element: FiveElement;
  organs: string;
  season: string;
  nutrition: NutritionInfo;
  cautions: string;
  modern_evidence_note: string;
  source_id: string;
  reviewed_by: string;
  reviewed_at: string;
  created_at: string;
  updated_at: string;
}

export interface Herb extends Food {
  risk_level: RiskLevel;
  contraindications: string;
  drug_interactions: string;
  max_dose_note: string;
}

export interface RecipeIngredient {
  food_slug?: string;
  name: string;
  amount: string;
  role: string;
}

export interface Recipe {
  id: string;
  slug: string;
  name: string;
  servings: number;
  prep_time_minutes: number;
  ingredients: RecipeIngredient[];
  steps: string[];
  yin_yang_note: string;
  five_element_balance: string;
  cooking_method: string;
  who_should_avoid: string;
  season: string;
  target_organs: string;
  health_goal: string;
  modern_evidence_note: string;
  source_id: string;
  reviewed_by: string;
  reviewed_at: string;
  created_at: string;
  updated_at: string;
}

export interface Condition {
  id: string;
  slug: string;
  name: string;
  summary: string;
  evidence_summary: string;
  diet_principles: string;
  red_flags: string;
  classic_view: string;
  practice_view: string;
  source_id: string;
  reviewed_by: string;
  reviewed_at: string;
  created_at: string;
  updated_at: string;
}

export interface YmylViolation {
  phrase: string;
  context: string;
  reason: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  condition_slug: string;
  classic_section: string;
  practice_section: string;
  modern_section: string;
  red_flags: string;
  status: ArticleStatus;
  ymyl_check_passed: boolean;
  ymyl_violations: YmylViolation[];
  source_ids: string[];
  reviewed_by: string;
  reviewed_at: string;
  created_at: string;
  updated_at: string;
}

export interface SeoMetadata {
  path: string;
  title: string;
  description: string;
  canonical_url: string;
  noindex: boolean;
  schema_type: string;
  updated_at: string;
}

export interface SearchResult {
  entity_type: 'food' | 'herb' | 'recipe' | 'condition' | 'article' | 'knowledge';
  entity_id: string;
  slug: string;
  title: string;
  snippet: string;
  meta: string;
}

export interface AuditLog {
  id: string;
  actor: string;
  action: string;
  entity_type: string;
  entity_id: string;
  detail: Record<string, unknown>;
  created_at: string;
}

export interface AiJobStepLog {
  id: string;
  job_id: string;
  step_name: string;
  status: 'ok' | 'warn' | 'error';
  message: string;
  created_at: string;
}

export interface AiJob {
  id: string;
  topic: string;
  knowledge_unit_ids: string[];
  status: 'queued' | 'running' | 'completed' | 'failed';
  article_id?: string;
  error_message: string;
  steps: AiJobStepLog[];
  created_at: string;
  updated_at: string;
}

export interface MediaAsset {
  id: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  r2_key: string;
  alt_text: string;
  created_at: string;
}

export interface QuizOption {
  label: string;
  score: number; // negative = Yin/cold tendency, positive = Yang/warm tendency
}

export interface QuizQuestion {
  id: string;
  order_index: number;
  prompt: string;
  options: QuizOption[];
}

export interface QuizResultRecord {
  id: string;
  tendency: string;
  score_yin_yang: number;
  created_at: string;
}

export interface GuideRules {
  include_articles_by_condition?: boolean;
  include_foods_categories?: string[];
  include_recipe_slugs?: string[];
  max_articles?: number;
  max_recipes?: number;
}

export interface Guide {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  condition_slug: string;
  audience: string;
  intro_markdown: string;
  kitchen_checklist: string[];
  rules: GuideRules;
  who_should_avoid: string;
  disclaimer: string;
  status: GuideStatus;
  version_tag: string;
  last_content_hash: string;
  last_compiled_at: string;
  download_count: number;
  reviewed_by: string;
  reviewed_at: string;
  created_at: string;
  updated_at: string;
}

export interface GuideSnapshot {
  id: string;
  guide_id: string;
  content_hash: string;
  version_tag: string;
  article_count: number;
  recipe_count: number;
  food_count: number;
  ku_count: number;
  r2_pdf_key: string;
  created_at: string;
}

export interface CompiledGuideResult {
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
  printHtml: string;
}

export interface BackupSnapshotMeta {
  id: string;
  label: string;
  created_at: string;
  counts: {
    sources: number;
    knowledge_units: number;
    foods: number;
    herbs: number;
    recipes: number;
    conditions: number;
    articles: number;
  };
}

export interface BackupExportPayload {
  exported_at: string;
  schema_version: string;
  sources: Source[];
  knowledge_units: KnowledgeUnit[];
  foods: Food[];
  herbs: Herb[];
  recipes: Recipe[];
  conditions: Condition[];
  articles: Article[];
  seo_metadata: SeoMetadata[];
}

export interface MonitoringSummary {
  status: 'healthy';
  checked_at: string;
  uptime_seconds: number;
  counts: {
    foods: number;
    herbs: number;
    recipes: number;
    conditions: number;
    articles_published: number;
    articles_pending: number;
    sources: number;
    knowledge_units: number;
    media_assets: number;
    audit_logs: number;
  };
  ai: {
    used_today: number;
    daily_limit: number;
    stale_jobs_failed: number;
  };
  backups: {
    snapshot_count: number;
    latest_snapshot_at: string | null;
  };
}

export interface Repository {
  // Read operations
  listSources(): Promise<Source[]>;
  getSourceById(id: string): Promise<Source | null>;
  listKnowledgeUnits(filter?: { layer?: KnowledgeLayer; masterSlug?: string }): Promise<KnowledgeUnit[]>;
  listMasters(): Promise<ClassicalMaster[]>;
  getMasterBySlug(slug: string): Promise<ClassicalMaster | null>;

  listFoods(filter?: { category?: string; element?: string; season?: string; nature?: string }): Promise<Food[]>;
  getFoodBySlug(slug: string): Promise<Food | null>;

  listHerbs(filter?: { riskLevel?: string; element?: string }): Promise<Herb[]>;
  getHerbBySlug(slug: string): Promise<Herb | null>;

  listRecipes(filter?: { season?: string; organ?: string; goal?: string; avoid?: string }): Promise<Recipe[]>;
  getRecipeBySlug(slug: string): Promise<Recipe | null>;

  listConditions(): Promise<Condition[]>;
  getConditionBySlug(slug: string): Promise<Condition | null>;

  listArticles(filter?: { status?: ArticleStatus; includeUnpublished?: boolean; conditionSlug?: string }): Promise<Article[]>;
  getArticleBySlug(slug: string, includeUnpublished?: boolean): Promise<Article | null>;
  getArticleById(id: string): Promise<Article | null>;

  search(query: string, limit?: number): Promise<SearchResult[]>;
  reindexAll(): Promise<{ indexed: number }>;

  listSeoMetadata(): Promise<SeoMetadata[]>;
  getSeoMetadata(path: string): Promise<SeoMetadata | null>;
  upsertSeoMetadata(meta: Omit<SeoMetadata, 'updated_at'>): Promise<SeoMetadata>;

  listQuizQuestions(): Promise<QuizQuestion[]>;
  saveQuizResult(record: Omit<QuizResultRecord, 'id' | 'created_at'>): Promise<QuizResultRecord>;

  // Write operations (CMS)
  createSource(input: Omit<Source, 'id' | 'created_at' | 'updated_at'>): Promise<Source>;
  createKnowledgeUnit(input: Omit<KnowledgeUnit, 'id' | 'created_at' | 'updated_at'>): Promise<KnowledgeUnit>;
  createFood(input: Omit<Food, 'id' | 'created_at' | 'updated_at'>): Promise<Food>;
  createHerb(input: Omit<Herb, 'id' | 'created_at' | 'updated_at'>): Promise<Herb>;
  createRecipe(input: Omit<Recipe, 'id' | 'created_at' | 'updated_at'>): Promise<Recipe>;
  createCondition(input: Omit<Condition, 'id' | 'created_at' | 'updated_at'>): Promise<Condition>;
  createArticle(input: Omit<Article, 'id' | 'created_at' | 'updated_at'>): Promise<Article>;
  updateArticle(id: string, patch: Partial<Article>): Promise<Article>;

  // Audit logs, AI jobs, Media
  addAuditLog(entry: Omit<AuditLog, 'id' | 'created_at'>): Promise<AuditLog>;
  listAuditLogs(limit?: number): Promise<AuditLog[]>;

  createAiJob(input: { topic: string; knowledge_unit_ids: string[] }): Promise<AiJob>;
  updateAiJob(id: string, patch: Partial<AiJob>): Promise<AiJob>;
  appendAiJobStep(jobId: string, step: Omit<AiJobStepLog, 'id' | 'job_id' | 'created_at'>): Promise<AiJobStepLog>;
  listAiJobs(limit?: number): Promise<AiJob[]>;
  countTodayAiJobs(): Promise<number>;
  failStaleAiJobs(maxAgeMinutes: number): Promise<number>;

  saveMediaAsset(asset: Omit<MediaAsset, 'id' | 'created_at'>, bytes: Uint8Array): Promise<MediaAsset>;
  listMediaAssets(): Promise<MediaAsset[]>;
  getMediaAssetBytes(id: string): Promise<{ asset: MediaAsset; bytes: Uint8Array } | null>;

  // Backups & Rollback
  createSnapshot(label: string): Promise<BackupSnapshotMeta>;
  listSnapshots(): Promise<BackupSnapshotMeta[]>;
  restoreSnapshot(id: string): Promise<{ restored: BackupSnapshotMeta; indexed: number }>;
  exportBackupData(): Promise<BackupExportPayload>;

  // Living Books (Guides)
  listGuides(filter?: { includeDrafts?: boolean }): Promise<Guide[]>;
  getGuideBySlug(slug: string, includeDrafts?: boolean): Promise<Guide | null>;
  getGuideById(id: string): Promise<Guide | null>;
  updateGuide(id: string, patch: Partial<Guide>): Promise<Guide>;
  incrementGuideDownloadCount(slug: string): Promise<void>;
  recordGuideSnapshot(snapshot: Omit<GuideSnapshot, 'id' | 'created_at'>): Promise<void>;
}

export interface CacheStore {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds?: number): Promise<void>;
  invalidatePrefix(prefix: string): Promise<void>;
}
