import {
  NotFoundError,
  QuotaExceededError,
  ValidationError,
  YmylConflictError,
} from '../domain/errors';
import type {
  AiJob,
  Article,
  ArticleStatus,
  AuditLog,
  BackupExportPayload,
  BackupSnapshotMeta,
  CacheStore,
  ClassicalMaster,
  CompiledGuideResult,
  Condition,
  Food,
  Guide,
  GuideRules,
  GuideStatus,
  Herb,
  KnowledgeLayer,
  KnowledgeUnit,
  MediaAsset,
  MonitoringSummary,
  QuizQuestion,
  QuizResultRecord,
  Recipe,
  Repository,
  SearchResult,
  SeoMetadata,
  Source,
} from '../domain/types';
import { checkYmylSafety, slugifyVietnamese, verifyImageMagicBytes } from '../domain/ymyl';
import { compileLivingGuide } from '../guides/livingBookCompiler';

export interface AiEditorialDraft {
  title: string;
  excerpt: string;
  classic_section: string;
  practice_section: string;
  modern_section: string;
  red_flags: string;
}

export type AiDrafterFn = (input: {
  topic: string;
  conditionSlug: string;
  knowledgeUnits: KnowledgeUnit[];
  sources: Source[];
}) => Promise<AiEditorialDraft>;

export class BepThucDuongService {
  private readonly startedAtMs = Date.now();

  constructor(
    private readonly repo: Repository,
    private readonly cache: CacheStore,
    private readonly aiDailyLimit = 20,
    private readonly aiDrafter?: AiDrafterFn
  ) {}

  private async cached<T>(key: string, loader: () => Promise<T>): Promise<T> {
    const hit = await this.cache.get<T>(key);
    if (hit !== null) return hit;
    const fresh = await loader();
    await this.cache.set(key, fresh, 120);
    return fresh;
  }

  // ---------- PUBLIC READ USE CASES ----------

  async getOverview(): Promise<{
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
  }> {
    return this.cached('pub:overview', async () => {
      const [foods, herbs, recipes, conditions, articles, sources, masters, knowledge] = await Promise.all([
        this.repo.listFoods(),
        this.repo.listHerbs(),
        this.repo.listRecipes(),
        this.repo.listConditions(),
        this.repo.listArticles({ status: 'published' }),
        this.repo.listSources(),
        this.repo.listMasters(),
        this.repo.listKnowledgeUnits(),
      ]);
      return {
        counts: {
          foods: foods.length,
          herbs: herbs.length,
          recipes: recipes.length,
          conditions: conditions.length,
          articles: articles.length,
          sources: sources.length,
          masters: masters.length,
          knowledge_units: knowledge.length,
        },
        featuredArticles: articles.slice(0, 4),
        featuredRecipes: recipes.slice(0, 4),
        featuredFoods: foods.slice(0, 6),
      };
    });
  }

  async listSources(): Promise<Source[]> {
    return this.cached('pub:sources', () => this.repo.listSources());
  }

  async listMasters(): Promise<ClassicalMaster[]> {
    return this.cached('pub:masters', () => this.repo.listMasters());
  }

  async getMasterDetail(slug: string): Promise<{
    master: ClassicalMaster;
    sources: Source[];
    knowledgeUnits: KnowledgeUnit[];
  }> {
    const master = await this.repo.getMasterBySlug(slug);
    if (!master) throw new NotFoundError('Không tìm thấy hồ sơ danh y.');
    const [allSources, knowledgeUnits] = await Promise.all([
      this.repo.listSources(),
      this.repo.listKnowledgeUnits({ masterSlug: slug }),
    ]);
    return {
      master,
      sources: allSources.filter((s) => master.source_ids.includes(s.id)),
      knowledgeUnits,
    };
  }

  async listKnowledgeUnits(filter?: { layer?: KnowledgeLayer; masterSlug?: string }): Promise<KnowledgeUnit[]> {
    return this.repo.listKnowledgeUnits(filter);
  }

  async listFoods(filter?: { category?: string; element?: string; season?: string; nature?: string }): Promise<Food[]> {
    const key = `pub:foods:${JSON.stringify(filter ?? {})}`;
    return this.cached(key, () => this.repo.listFoods(filter));
  }

  async getFoodDetail(slug: string): Promise<{ food: Food; source: Source | null; relatedRecipes: Recipe[] }> {
    const food = await this.repo.getFoodBySlug(slug);
    if (!food) throw new NotFoundError('Không tìm thấy thực phẩm yêu cầu.');
    const [source, recipes] = await Promise.all([
      food.source_id ? this.repo.getSourceById(food.source_id) : Promise.resolve(null),
      this.repo.listRecipes(),
    ]);
    const relatedRecipes = recipes.filter((r) =>
      r.ingredients.some((i) => i.food_slug === food.slug)
    );
    return { food, source, relatedRecipes };
  }

  async listHerbs(filter?: { riskLevel?: string; element?: string }): Promise<Herb[]> {
    const key = `pub:herbs:${JSON.stringify(filter ?? {})}`;
    return this.cached(key, () => this.repo.listHerbs(filter));
  }

  async getHerbDetail(slug: string): Promise<{ herb: Herb; source: Source | null }> {
    const herb = await this.repo.getHerbBySlug(slug);
    if (!herb) throw new NotFoundError('Không tìm thấy dược thảo yêu cầu.');
    const source = herb.source_id ? await this.repo.getSourceById(herb.source_id) : null;
    return { herb, source };
  }

  async listRecipes(filter?: { season?: string; organ?: string; goal?: string; avoid?: string }): Promise<Recipe[]> {
    const key = `pub:recipes:${JSON.stringify(filter ?? {})}`;
    return this.cached(key, () => this.repo.listRecipes(filter));
  }

  async getRecipeDetail(slug: string): Promise<{ recipe: Recipe; source: Source | null }> {
    const recipe = await this.repo.getRecipeBySlug(slug);
    if (!recipe) throw new NotFoundError('Không tìm thấy công thức yêu cầu.');
    const source = await this.repo.getSourceById(recipe.source_id);
    return { recipe, source };
  }

  async listConditions(): Promise<Condition[]> {
    return this.cached('pub:conditions', () => this.repo.listConditions());
  }

  async getConditionDetail(slug: string): Promise<{
    condition: Condition;
    source: Source | null;
    articles: Article[];
  }> {
    const condition = await this.repo.getConditionBySlug(slug);
    if (!condition) throw new NotFoundError('Không tìm thấy chủ đề bệnh lý.');
    const [source, articles] = await Promise.all([
      condition.source_id ? this.repo.getSourceById(condition.source_id) : Promise.resolve(null),
      this.repo.listArticles({ status: 'published', conditionSlug: slug }),
    ]);
    return { condition, source, articles };
  }

  async listArticles(filter?: { status?: ArticleStatus; includeUnpublished?: boolean; conditionSlug?: string }): Promise<Article[]> {
    if (!filter?.includeUnpublished && (!filter?.status || filter.status === 'published')) {
      const key = `pub:articles:${filter?.conditionSlug ?? 'all'}`;
      return this.cached(key, () => this.repo.listArticles({ status: 'published', conditionSlug: filter?.conditionSlug }));
    }
    return this.repo.listArticles(filter);
  }

  async getArticleDetail(slug: string, includeUnpublished = false): Promise<{
    article: Article;
    sources: Source[];
    condition: Condition | null;
  }> {
    const article = await this.repo.getArticleBySlug(slug, includeUnpublished);
    if (!article) throw new NotFoundError('Không tìm thấy bài viết yêu cầu.');
    const [allSources, condition] = await Promise.all([
      this.repo.listSources(),
      article.condition_slug ? this.repo.getConditionBySlug(article.condition_slug) : Promise.resolve(null),
    ]);
    return {
      article,
      sources: allSources.filter((s) => article.source_ids.includes(s.id)),
      condition,
    };
  }

  async search(query: string): Promise<SearchResult[]> {
    const clean = query.trim();
    if (!clean) return [];
    return this.repo.search(clean, 30);
  }

  async listQuizQuestions(): Promise<QuizQuestion[]> {
    return this.cached('pub:quiz', () => this.repo.listQuizQuestions());
  }

  async saveAnonymousQuizResult(input: { tendency: string; score_yin_yang: number }): Promise<QuizResultRecord> {
    if (!input.tendency?.trim()) {
      throw new ValidationError('Thiếu kết quả thiên hướng thể trạng.');
    }
    return this.repo.saveQuizResult({
      tendency: input.tendency.trim().slice(0, 80),
      score_yin_yang: Math.max(-15, Math.min(15, Math.round(Number(input.score_yin_yang) || 0))),
    });
  }

  // ---------- ADMIN / CMS WRITE USE CASES ----------

  async createSource(input: Omit<Source, 'id' | 'created_at' | 'updated_at'>, actor = 'admin'): Promise<Source> {
    if (!input.title?.trim() || !input.author?.trim()) {
      throw new ValidationError('Nguồn tri thức bắt buộc có tên tài liệu và tác giả.');
    }
    if (!['public_domain', 'licensed', 'copyrighted', 'unknown'].includes(input.licence_status)) {
      throw new ValidationError('Trạng thái bản quyền (licence_status) không hợp lệ.');
    }
    const created = await this.repo.createSource(input);
    await this.cache.invalidatePrefix('pub:');
    await this.repo.addAuditLog({
      actor,
      action: 'CREATE_SOURCE',
      entity_type: 'source',
      entity_id: created.id,
      detail: { title: created.title, licence_status: created.licence_status },
    });
    return created;
  }

  async createKnowledgeUnit(
    input: Omit<KnowledgeUnit, 'id' | 'created_at' | 'updated_at'>,
    actor = 'admin'
  ): Promise<KnowledgeUnit> {
    if (!input.title?.trim() || !input.summary?.trim() || !input.source_id?.trim()) {
      throw new ValidationError('Đơn vị tri thức bắt buộc có tiêu đề, tóm tắt tự viết và nguồn tham chiếu.');
    }
    const source = await this.repo.getSourceById(input.source_id);
    if (!source) {
      throw new ValidationError('Nguồn tham chiếu (source_id) không tồn tại.');
    }
    const ymyl = checkYmylSafety({ title: input.title, summary: input.summary });
    if (!ymyl.passed) {
      throw new YmylConflictError('Nội dung vi phạm bộ lọc an toàn YMYL.', ymyl.violations);
    }
    const created = await this.repo.createKnowledgeUnit(input);
    await this.cache.invalidatePrefix('pub:');
    await this.repo.addAuditLog({
      actor,
      action: 'CREATE_KNOWLEDGE_UNIT',
      entity_type: 'knowledge_unit',
      entity_id: created.id,
      detail: { title: created.title, layer: created.layer, source_id: created.source_id },
    });
    return created;
  }

  async createFood(input: Omit<Food, 'id' | 'created_at' | 'updated_at'>, actor = 'admin'): Promise<Food> {
    if (!input.name?.trim() || !input.source_id?.trim()) {
      throw new ValidationError('Thực phẩm bắt buộc có tên và nguồn tham chiếu.');
    }
    const source = await this.repo.getSourceById(input.source_id);
    if (!source) throw new ValidationError('Nguồn tham chiếu không tồn tại.');
    const ymyl = checkYmylSafety({
      name: input.name,
      cautions: input.cautions,
      modern_evidence_note: input.modern_evidence_note,
    });
    if (!ymyl.passed) {
      throw new YmylConflictError('Nội dung thực phẩm vi phạm bộ lọc an toàn YMYL.', ymyl.violations);
    }
    const slug = input.slug?.trim() || slugifyVietnamese(input.name);
    const created = await this.repo.createFood({ ...input, slug });
    await this.cache.invalidatePrefix('pub:');
    await this.repo.addAuditLog({
      actor,
      action: 'CREATE_FOOD',
      entity_type: 'food',
      entity_id: created.id,
      detail: { name: created.name, slug: created.slug },
    });
    return created;
  }

  async createHerb(input: Omit<Herb, 'id' | 'created_at' | 'updated_at'>, actor = 'admin'): Promise<Herb> {
    if (!input.name?.trim() || !input.contraindications?.trim() || !input.source_id?.trim()) {
      throw new ValidationError('Dược thảo bắt buộc có tên, chống chỉ định (contraindications) và nguồn tham chiếu.');
    }
    if (!['low', 'moderate', 'high'].includes(input.risk_level)) {
      throw new ValidationError('Dược thảo bắt buộc có mức độ rủi ro (low / moderate / high).');
    }
    const source = await this.repo.getSourceById(input.source_id);
    if (!source) throw new ValidationError('Nguồn tham chiếu không tồn tại.');
    const ymyl = checkYmylSafety({
      name: input.name,
      cautions: input.cautions,
      modern_evidence_note: input.modern_evidence_note,
    });
    if (!ymyl.passed) {
      throw new YmylConflictError('Nội dung dược thảo vi phạm bộ lọc an toàn YMYL.', ymyl.violations);
    }
    const slug = input.slug?.trim() || slugifyVietnamese(input.name);
    const created = await this.repo.createHerb({ ...input, slug });
    await this.cache.invalidatePrefix('pub:');
    await this.repo.addAuditLog({
      actor,
      action: 'CREATE_HERB',
      entity_type: 'herb',
      entity_id: created.id,
      detail: { name: created.name, risk_level: created.risk_level },
    });
    return created;
  }

  async createRecipe(input: Omit<Recipe, 'id' | 'created_at' | 'updated_at'>, actor = 'admin'): Promise<Recipe> {
    if (!input.name?.trim()) {
      throw new ValidationError('Công thức bắt buộc có tên món.');
    }
    if (!input.who_should_avoid?.trim()) {
      throw new ValidationError('Công thức bắt buộc ghi rõ đối tượng cần tránh hoặc thận trọng (who_should_avoid).');
    }
    if (!input.source_id?.trim()) {
      throw new ValidationError('Công thức bắt buộc chọn ít nhất một nguồn tham chiếu.');
    }
    const source = await this.repo.getSourceById(input.source_id);
    if (!source) throw new ValidationError('Nguồn tham chiếu không tồn tại.');

    const ymyl = checkYmylSafety({
      name: input.name,
      yin_yang_note: input.yin_yang_note,
      five_element_balance: input.five_element_balance,
      modern_evidence_note: input.modern_evidence_note,
    });
    if (!ymyl.passed) {
      throw new YmylConflictError('Nội dung công thức vi phạm bộ lọc an toàn YMYL.', ymyl.violations);
    }
    const slug = input.slug?.trim() || slugifyVietnamese(input.name);
    const created = await this.repo.createRecipe({ ...input, slug });
    await this.cache.invalidatePrefix('pub:');
    await this.repo.addAuditLog({
      actor,
      action: 'CREATE_RECIPE',
      entity_type: 'recipe',
      entity_id: created.id,
      detail: { name: created.name, source_id: created.source_id },
    });
    return created;
  }

  async createCondition(
    input: Omit<Condition, 'id' | 'created_at' | 'updated_at'>,
    actor = 'admin'
  ): Promise<Condition> {
    if (!input.name?.trim() || !input.summary?.trim() || !input.source_id?.trim()) {
      throw new ValidationError('Bệnh lý bắt buộc có tên, tóm tắt và nguồn tham chiếu.');
    }
    if (!input.red_flags?.trim()) {
      throw new ValidationError('Bệnh lý bắt buộc có mục dấu hiệu cần khám bác sĩ ngay (red_flags).');
    }
    const source = await this.repo.getSourceById(input.source_id);
    if (!source) throw new ValidationError('Nguồn tham chiếu không tồn tại.');

    const ymyl = checkYmylSafety({
      name: input.name,
      summary: input.summary,
      evidence_summary: input.evidence_summary,
      diet_principles: input.diet_principles,
      classic_view: input.classic_view,
      practice_view: input.practice_view,
    });
    if (!ymyl.passed) {
      throw new YmylConflictError('Nội dung chủ đề bệnh lý vi phạm bộ lọc an toàn YMYL.', ymyl.violations);
    }

    const slug = input.slug?.trim() || slugifyVietnamese(input.name);
    const created = await this.repo.createCondition({
      ...input,
      slug,
      name: input.name.trim(),
      summary: input.summary.trim(),
      red_flags: input.red_flags.trim(),
      reviewed_at: input.reviewed_at?.trim() || new Date().toISOString().slice(0, 10),
    });
    await this.cache.invalidatePrefix('pub:');
    await this.repo.addAuditLog({
      actor,
      action: 'CREATE_CONDITION',
      entity_type: 'condition',
      entity_id: created.id,
      detail: { name: created.name, slug: created.slug },
    });
    return created;
  }

  async createArticle(
    input: {
      title: string;
      slug?: string;
      excerpt: string;
      condition_slug: string;
      classic_section: string;
      practice_section: string;
      modern_section: string;
      red_flags: string;
      source_ids: string[];
      reviewed_by?: string;
      reviewed_at?: string;
      status?: ArticleStatus;
      override_reason?: string;
    },
    actor = 'admin'
  ): Promise<Article> {
    if (!input.title?.trim()) throw new ValidationError('Bài viết bắt buộc có tiêu đề.');
    if (!input.source_ids?.length) {
      throw new ValidationError('Bài viết bắt buộc gắn ít nhất một nguồn tham chiếu.');
    }
    for (const sid of input.source_ids) {
      const src = await this.repo.getSourceById(sid);
      if (!src) throw new ValidationError(`Nguồn tham chiếu không tồn tại: ${sid}`);
    }

    const ymyl = checkYmylSafety({
      title: input.title,
      excerpt: input.excerpt,
      classic_section: input.classic_section,
      practice_section: input.practice_section,
      modern_section: input.modern_section,
    });

    const desiredStatus: ArticleStatus = input.status ?? 'draft';
    if (desiredStatus === 'published') {
      if (!input.reviewed_by?.trim()) {
        throw new ValidationError('Không thể xuất bản bài viết khi chưa có Người rà soát (reviewed_by).');
      }
      if (!ymyl.passed && !input.override_reason?.trim()) {
        throw new YmylConflictError(
          'Bài viết không vượt qua bộ lọc an toàn YMYL. Cần chỉnh sửa hoặc nhập lý do ngoại lệ (override_reason).',
          ymyl.violations
        );
      }
    }

    const slug = input.slug?.trim() || slugifyVietnamese(input.title);
    const created = await this.repo.createArticle({
      slug,
      title: input.title.trim(),
      excerpt: input.excerpt.trim(),
      condition_slug: input.condition_slug?.trim() ?? '',
      classic_section: input.classic_section.trim(),
      practice_section: input.practice_section.trim(),
      modern_section: input.modern_section.trim(),
      red_flags: input.red_flags.trim(),
      status: desiredStatus,
      ymyl_check_passed: ymyl.passed,
      ymyl_violations: ymyl.violations,
      source_ids: input.source_ids,
      reviewed_by: input.reviewed_by?.trim() ?? '',
      reviewed_at: input.reviewed_at?.trim() ?? (input.reviewed_by?.trim() ? new Date().toISOString().slice(0, 10) : ''),
    });

    await this.cache.invalidatePrefix('pub:');
    await this.repo.addAuditLog({
      actor,
      action: input.override_reason ? 'CREATE_ARTICLE_YMYL_OVERRIDE' : 'CREATE_ARTICLE',
      entity_type: 'article',
      entity_id: created.id,
      detail: {
        title: created.title,
        status: created.status,
        ymyl_passed: ymyl.passed,
        override_reason: input.override_reason ?? null,
      },
    });
    return created;
  }

  async approveOrUpdateArticle(
    id: string,
    patch: {
      title?: string;
      excerpt?: string;
      classic_section?: string;
      practice_section?: string;
      modern_section?: string;
      red_flags?: string;
      status?: ArticleStatus;
      reviewed_by?: string;
      reviewed_at?: string;
      override_reason?: string;
    },
    actor = 'admin'
  ): Promise<Article> {
    const existing = await this.repo.getArticleById(id);
    if (!existing) throw new NotFoundError('Không tìm thấy bài viết.');

    const merged = {
      title: patch.title ?? existing.title,
      excerpt: patch.excerpt ?? existing.excerpt,
      classic_section: patch.classic_section ?? existing.classic_section,
      practice_section: patch.practice_section ?? existing.practice_section,
      modern_section: patch.modern_section ?? existing.modern_section,
      red_flags: patch.red_flags ?? existing.red_flags,
      reviewed_by: patch.reviewed_by ?? existing.reviewed_by,
      reviewed_at: patch.reviewed_at ?? existing.reviewed_at,
      status: patch.status ?? existing.status,
    };

    const ymyl = checkYmylSafety({
      title: merged.title,
      excerpt: merged.excerpt,
      classic_section: merged.classic_section,
      practice_section: merged.practice_section,
      modern_section: merged.modern_section,
    });

    if (merged.status === 'published') {
      if (!merged.reviewed_by?.trim()) {
        throw new ValidationError('Nút xuất bản bị khoá: bài viết phải có Người rà soát trước khi xuất bản.');
      }
      if (!ymyl.passed && !patch.override_reason?.trim()) {
        throw new YmylConflictError(
          'Bài viết không đạt kiểm tra YMYL (HTTP 409). Để vượt bộ lọc, bắt buộc nhập lý do giải trình và ghi nhật ký.',
          ymyl.violations
        );
      }
    }

    const updated = await this.repo.updateArticle(id, {
      ...merged,
      reviewed_at: merged.reviewed_at || (merged.reviewed_by ? new Date().toISOString().slice(0, 10) : ''),
      ymyl_check_passed: ymyl.passed,
      ymyl_violations: ymyl.violations,
    });

    await this.cache.invalidatePrefix('pub:');
    await this.repo.addAuditLog({
      actor,
      action: patch.override_reason ? 'APPROVE_ARTICLE_YMYL_OVERRIDE' : 'UPDATE_ARTICLE',
      entity_type: 'article',
      entity_id: id,
      detail: {
        status: updated.status,
        reviewed_by: updated.reviewed_by,
        ymyl_passed: ymyl.passed,
        override_reason: patch.override_reason ?? null,
      },
    });
    return updated;
  }

  async runAiEditorialDraft(
    input: { topic: string; condition_slug?: string; knowledge_unit_ids: string[] },
    actor = 'admin'
  ): Promise<{ job: AiJob; article: Article }> {
    // 1. Fail stale jobs older than 10 minutes
    await this.repo.failStaleAiJobs(10);

    // 2. Enforce daily quota
    const usedToday = await this.repo.countTodayAiJobs();
    if (usedToday >= this.aiDailyLimit) {
      throw new QuotaExceededError(`Đã đạt hạn mức gọi trợ lý AI trong ngày (${this.aiDailyLimit} lượt/ngày).`);
    }

    if (!input.topic?.trim()) {
      throw new ValidationError('Cần nhập chủ đề cho bản nháp AI.');
    }
    if (!input.knowledge_unit_ids?.length) {
      throw new ValidationError('Trợ lý AI chỉ được tổng hợp từ các đơn vị tri thức (knowledge_units) đã nhập.');
    }

    const allKnowledge = await this.repo.listKnowledgeUnits();
    const selectedUnits = allKnowledge.filter((ku) => input.knowledge_unit_ids.includes(ku.id));
    if (!selectedUnits.length) {
      throw new ValidationError('Không tìm thấy đơn vị tri thức hợp lệ để tổng hợp.');
    }

    const allSources = await this.repo.listSources();
    const sourceIds = Array.from(new Set(selectedUnits.map((ku) => ku.source_id)));
    const linkedSources = allSources.filter((s) => sourceIds.includes(s.id));

    const job = await this.repo.createAiJob({
      topic: input.topic.trim(),
      knowledge_unit_ids: selectedUnits.map((ku) => ku.id),
    });

    await this.repo.appendAiJobStep(job.id, {
      step_name: 'load_knowledge_units',
      status: 'ok',
      message: `Đã nạp ${selectedUnits.length} đơn vị tri thức đã kiểm chứng bản quyền từ ${linkedSources.length} nguồn.`,
    });

    if (!this.aiDrafter) {
      await this.repo.updateAiJob(job.id, {
        status: 'failed',
        error_message: 'Chưa cấu hình dịch vụ Gemini trên máy chủ.',
      });
      throw new ValidationError('Trợ lý AI chưa được cấu hình trên môi trường này.');
    }

    try {
      await this.repo.appendAiJobStep(job.id, {
        step_name: 'gemini_draft_generation',
        status: 'ok',
        message: 'Đang gọi Gemini (server-side) tổng hợp bản nháp 3 lớp thông tin.',
      });

      const draft = await this.aiDrafter({
        topic: input.topic.trim(),
        conditionSlug: input.condition_slug?.trim() ?? '',
        knowledgeUnits: selectedUnits,
        sources: linkedSources,
      });

      const ymyl = checkYmylSafety({
        title: draft.title,
        excerpt: draft.excerpt,
        classic_section: draft.classic_section,
        practice_section: draft.practice_section,
        modern_section: draft.modern_section,
      });

      await this.repo.appendAiJobStep(job.id, {
        step_name: 'ymyl_safety_filter',
        status: ymyl.passed ? 'ok' : 'warn',
        message: ymyl.passed
          ? 'Bản nháp vượt qua kiểm tra YMYL ban đầu.'
          : `Phát hiện ${ymyl.violations.length} cảnh báo YMYL — giữ ở trạng thái chờ duyệt (review).`,
      });

      // Rule: AI drafts ALWAYS land in 'review', NEVER auto-published.
      const article = await this.repo.createArticle({
        slug: `${slugifyVietnamese(draft.title)}-${Date.now().toString(36).slice(-4)}`,
        title: draft.title,
        excerpt: draft.excerpt,
        condition_slug: input.condition_slug?.trim() ?? '',
        classic_section: draft.classic_section,
        practice_section: draft.practice_section,
        modern_section: draft.modern_section,
        red_flags: draft.red_flags,
        status: 'review',
        ymyl_check_passed: ymyl.passed,
        ymyl_violations: ymyl.violations,
        source_ids: sourceIds,
        reviewed_by: '',
        reviewed_at: '',
      });

      const finishedJob = await this.repo.updateAiJob(job.id, {
        status: 'completed',
        article_id: article.id,
      });

      await this.repo.addAuditLog({
        actor,
        action: 'AI_DRAFT_CREATED',
        entity_type: 'article',
        entity_id: article.id,
        detail: {
          job_id: job.id,
          knowledge_unit_ids: selectedUnits.map((u) => u.id),
          ymyl_passed: ymyl.passed,
        },
      });

      return { job: finishedJob, article };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi không xác định khi tạo bản nháp AI.';
      await this.repo.appendAiJobStep(job.id, {
        step_name: 'error',
        status: 'error',
        message: msg,
      });
      await this.repo.updateAiJob(job.id, {
        status: 'failed',
        error_message: msg,
      });
      throw err;
    }
  }

  async uploadMedia(
    input: { filename: string; alt_text: string; bytes: Uint8Array },
    actor = 'admin'
  ): Promise<MediaAsset> {
    if (input.bytes.byteLength === 0) {
      throw new ValidationError('Tệp ảnh trống.');
    }
    if (input.bytes.byteLength > 2 * 1024 * 1024) {
      throw new ValidationError('Kích thước ảnh vượt quá giới hạn 2 MB.');
    }
    const magic = verifyImageMagicBytes(input.bytes);
    if (!magic.valid || !magic.mimeType || !magic.extension) {
      throw new ValidationError('Định dạng ảnh không hợp lệ (chỉ chấp nhận PNG, JPEG, WebP, GIF đúng magic byte).');
    }

    const safeStem = slugifyVietnamese(input.filename.replace(/\.[^.]+$/, '')) || 'image';
    const r2Key = `uploads/${Date.now()}-${safeStem}.${magic.extension}`;
    const asset = await this.repo.saveMediaAsset(
      {
        filename: `${safeStem}.${magic.extension}`,
        mime_type: magic.mimeType,
        size_bytes: input.bytes.byteLength,
        r2_key: r2Key,
        alt_text: input.alt_text.trim() || safeStem,
      },
      input.bytes
    );

    await this.repo.addAuditLog({
      actor,
      action: 'UPLOAD_MEDIA',
      entity_type: 'media',
      entity_id: asset.id,
      detail: { filename: asset.filename, mime_type: asset.mime_type, size_bytes: asset.size_bytes },
    });
    return asset;
  }

  async reindexSearch(actor = 'admin'): Promise<{ indexed: number }> {
    const result = await this.repo.reindexAll();
    await this.repo.addAuditLog({
      actor,
      action: 'REINDEX_FTS',
      entity_type: 'search_index',
      entity_id: 'all',
      detail: result,
    });
    return result;
  }

  async listSeoMetadata(): Promise<SeoMetadata[]> {
    return this.repo.listSeoMetadata();
  }

  async upsertSeoMetadata(meta: Omit<SeoMetadata, 'updated_at'>, actor = 'admin'): Promise<SeoMetadata> {
    if (!meta.path?.startsWith('/')) {
      throw new ValidationError('Đường dẫn SEO phải bắt đầu bằng dấu "/".');
    }
    const saved = await this.repo.upsertSeoMetadata(meta);
    await this.repo.addAuditLog({
      actor,
      action: 'UPSERT_SEO',
      entity_type: 'seo',
      entity_id: saved.path,
      detail: { title: saved.title, noindex: saved.noindex },
    });
    return saved;
  }

  async listAuditLogs(): Promise<AuditLog[]> {
    return this.repo.listAuditLogs(100);
  }

  async listAiJobs(): Promise<{ jobs: AiJob[]; usedToday: number; dailyLimit: number }> {
    await this.repo.failStaleAiJobs(10);
    const [jobs, usedToday] = await Promise.all([this.repo.listAiJobs(50), this.repo.countTodayAiJobs()]);
    return { jobs, usedToday, dailyLimit: this.aiDailyLimit };
  }

  async listMediaAssets(): Promise<MediaAsset[]> {
    return this.repo.listMediaAssets();
  }

  async getMediaAssetBytes(id: string): Promise<{ asset: MediaAsset; bytes: Uint8Array } | null> {
    return this.repo.getMediaAssetBytes(id);
  }

  async getMonitoringSummary(): Promise<MonitoringSummary> {
    const staleFailed = await this.repo.failStaleAiJobs(10);
    const [
      foods,
      herbs,
      recipes,
      conditions,
      allArticles,
      sources,
      knowledgeUnits,
      media,
      auditLogs,
      usedToday,
      snapshots,
    ] = await Promise.all([
      this.repo.listFoods(),
      this.repo.listHerbs(),
      this.repo.listRecipes(),
      this.repo.listConditions(),
      this.repo.listArticles({ includeUnpublished: true }),
      this.repo.listSources(),
      this.repo.listKnowledgeUnits(),
      this.repo.listMediaAssets(),
      this.repo.listAuditLogs(200),
      this.repo.countTodayAiJobs(),
      this.repo.listSnapshots(),
    ]);

    return {
      status: 'healthy',
      checked_at: new Date().toISOString(),
      uptime_seconds: Math.max(1, Math.floor((Date.now() - this.startedAtMs) / 1000)),
      counts: {
        foods: foods.length,
        herbs: herbs.length,
        recipes: recipes.length,
        conditions: conditions.length,
        articles_published: allArticles.filter((a) => a.status === 'published').length,
        articles_pending: allArticles.filter((a) => a.status !== 'published').length,
        sources: sources.length,
        knowledge_units: knowledgeUnits.length,
        media_assets: media.length,
        audit_logs: auditLogs.length,
      },
      ai: {
        used_today: usedToday,
        daily_limit: this.aiDailyLimit,
        stale_jobs_failed: staleFailed,
      },
      backups: {
        snapshot_count: snapshots.length,
        latest_snapshot_at: snapshots[0]?.created_at ?? null,
      },
    };
  }

  async listBackups(): Promise<BackupSnapshotMeta[]> {
    return this.repo.listSnapshots();
  }

  async createBackup(label: string, actor = 'admin'): Promise<BackupSnapshotMeta> {
    const snap = await this.repo.createSnapshot(label);
    await this.repo.addAuditLog({
      actor,
      action: 'CREATE_BACKUP',
      entity_type: 'backup',
      entity_id: snap.id,
      detail: { label: snap.label, counts: snap.counts },
    });
    return snap;
  }

  async restoreBackup(id: string, actor = 'admin'): Promise<{ restored: BackupSnapshotMeta; indexed: number }> {
    const result = await this.repo.restoreSnapshot(id);
    await this.cache.invalidatePrefix('pub:');
    await this.repo.addAuditLog({
      actor,
      action: 'ROLLBACK_SNAPSHOT',
      entity_type: 'backup',
      entity_id: id,
      detail: { label: result.restored.label, indexed: result.indexed },
    });
    return result;
  }

  async exportBackup(actor = 'admin'): Promise<BackupExportPayload> {
    const payload = await this.repo.exportBackupData();
    await this.repo.addAuditLog({
      actor,
      action: 'EXPORT_BACKUP',
      entity_type: 'backup',
      entity_id: payload.exported_at,
      detail: {
        foods: payload.foods.length,
        recipes: payload.recipes.length,
        articles: payload.articles.length,
      },
    });
    return payload;
  }

  // ---------- LIVING BOOKS (GUIDES) ----------

  async listPublishedGuides(): Promise<Guide[]> {
    return this.cached('pub:guides', () => this.repo.listGuides({ includeDrafts: false }));
  }

  async compileGuideBySlug(slug: string, baseUrl: string): Promise<CompiledGuideResult> {
    const guide = await this.repo.getGuideBySlug(slug, false);
    if (!guide || guide.status !== 'published') {
      throw new NotFoundError('Không tìm thấy tài liệu cẩm nang đã xuất bản.');
    }
    return compileLivingGuide({
      guide,
      repo: this.repo,
      cache: this.cache,
      baseUrl,
    });
  }

  async incrementGuideDownloadCount(slug: string): Promise<void> {
    await this.repo.incrementGuideDownloadCount(slug);
    await this.cache.invalidatePrefix('pub:guides');
  }

  async listAdminGuides(): Promise<Guide[]> {
    return this.repo.listGuides({ includeDrafts: true });
  }

  async updateGuide(
    id: string,
    input: {
      title?: string;
      subtitle?: string;
      condition_slug?: string;
      audience?: string;
      intro_markdown?: string;
      kitchen_checklist?: string[];
      kitchen_checklist_json?: string;
      rules?: GuideRules;
      rules_json?: string;
      who_should_avoid?: string;
      disclaimer?: string;
      status?: GuideStatus;
      reviewed_by?: string;
      reviewed_at?: string;
    },
    actor = 'admin'
  ): Promise<Guide> {
    const existing = await this.repo.getGuideById(id);
    if (!existing) throw new NotFoundError('Không tìm thấy tài liệu cẩm nang.');

    let parsedChecklist = input.kitchen_checklist;
    if (!parsedChecklist && typeof input.kitchen_checklist_json === 'string') {
      try {
        const raw = JSON.parse(input.kitchen_checklist_json);
        if (Array.isArray(raw)) parsedChecklist = raw.map((x) => String(x));
      } catch {
        throw new ValidationError('kitchen_checklist_json không phải mảng JSON hợp lệ.');
      }
    }

    let parsedRules = input.rules;
    if (!parsedRules && typeof input.rules_json === 'string') {
      try {
        const raw = JSON.parse(input.rules_json);
        if (raw && typeof raw === 'object') parsedRules = raw as GuideRules;
      } catch {
        throw new ValidationError('rules_json không phải đối tượng JSON hợp lệ.');
      }
    }

    const ymyl = checkYmylSafety({
      title: input.title ?? existing.title,
      subtitle: input.subtitle ?? existing.subtitle,
      audience: input.audience ?? existing.audience,
      intro_markdown: input.intro_markdown ?? existing.intro_markdown,
      kitchen_checklist: (parsedChecklist ?? existing.kitchen_checklist).join('\n'),
    });
    if (!ymyl.passed) {
      throw new YmylConflictError(
        'Nội dung tài liệu cẩm nang chứa cụm từ vi phạm tiêu chuẩn an toàn YMYL.',
        ymyl.violations
      );
    }

    const nextWhoShouldAvoid = (input.who_should_avoid ?? existing.who_should_avoid).trim();
    if (!nextWhoShouldAvoid) {
      throw new ValidationError('Mọi tài liệu cẩm nang bắt buộc phải có mục đối tượng cần thận trọng (who_should_avoid).');
    }

    const updated = await this.repo.updateGuide(id, {
      title: input.title?.trim() || existing.title,
      subtitle: input.subtitle !== undefined ? input.subtitle.trim() : existing.subtitle,
      condition_slug: input.condition_slug !== undefined ? input.condition_slug.trim() : existing.condition_slug,
      audience: input.audience !== undefined ? input.audience.trim() : existing.audience,
      intro_markdown: input.intro_markdown !== undefined ? input.intro_markdown.trim() : existing.intro_markdown,
      kitchen_checklist: parsedChecklist ?? existing.kitchen_checklist,
      rules: parsedRules ?? existing.rules,
      who_should_avoid: nextWhoShouldAvoid,
      disclaimer: input.disclaimer !== undefined ? input.disclaimer.trim() : existing.disclaimer,
      status: input.status ?? existing.status,
      reviewed_by: input.reviewed_by?.trim() || existing.reviewed_by,
      reviewed_at: input.reviewed_at?.trim() || new Date().toISOString().slice(0, 10),
    });

    await Promise.all([
      this.cache.invalidatePrefix('pub:guides'),
      this.cache.invalidatePrefix(`guide:compiled:${updated.slug}:`),
    ]);

    await this.repo.addAuditLog({
      actor,
      action: 'UPDATE_GUIDE',
      entity_type: 'guide',
      entity_id: updated.id,
      detail: { slug: updated.slug, status: updated.status, reviewed_by: updated.reviewed_by },
    });

    return updated;
  }
}
