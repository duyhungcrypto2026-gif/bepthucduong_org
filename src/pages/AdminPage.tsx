import { useCallback, useEffect, useState } from 'react';
import { Download, Lock, LogOut, RefreshCw, RotateCcw, ShieldAlert, Upload } from 'lucide-react';
import type {
  Article,
  BackupSnapshotMeta,
  FiveElement,
  FoodNature,
  LicenceStatus,
  MonitoringSummary,
  YmylViolation,
} from '../../core/domain/types';
import { ApiClientError, api, type AdminDashboardData } from '../lib/api';

type AdminTab =
  | 'overview'
  | 'articles'
  | 'recipes'
  | 'foods'
  | 'herbs'
  | 'conditions'
  | 'sources'
  | 'ai'
  | 'seo'
  | 'media'
  | 'audit'
  | 'backup';

export function AdminPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  // Security rule: Admin token is stored strictly in React memory (never localStorage/sessionStorage).
  const [token, setToken] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'env_token' | 'claimed' | 'needs_setup' | 'loading'>('loading');
  const [secretInput, setSecretInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [dash, setDash] = useState<AdminDashboardData | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Article publish / review controls
  const [reviewers, setReviewers] = useState<Record<string, string>>({});
  const [overrideReasons, setOverrideReasons] = useState<Record<string, string>>({});
  const [overrideOpenId, setOverrideOpenId] = useState<string | null>(null);

  // New Article form
  const [artTitle, setArtTitle] = useState('');
  const [artExcerpt, setArtExcerpt] = useState('');
  const [artCondition, setArtCondition] = useState('tang-huyet-ap');
  const [artClassic, setArtClassic] = useState('');
  const [artPractice, setArtPractice] = useState('');
  const [artModern, setArtModern] = useState('');
  const [artRedFlags, setArtRedFlags] = useState('');
  const [artSourceId, setArtSourceId] = useState('src-who-diet');
  const [artReviewer, setArtReviewer] = useState('');
  const [ymylPreview, setYmylPreview] = useState<{ passed: boolean; violations: YmylViolation[] } | null>(null);

  // New Recipe form (mandatory who_should_avoid & source_id)
  const [recName, setRecName] = useState('');
  const [recSeason, setRecSeason] = useState('Thu – Đông');
  const [recOrgans, setRecOrgans] = useState('Tỳ, Vị');
  const [recGoal, setRecGoal] = useState('Hỗ trợ tiêu hoá êm dịu');
  const [recMethod, setRecMethod] = useState('Hầm lửa nhỏ');
  const [recYinYang, setRecYinYang] = useState('');
  const [recFiveElem, setRecFiveElem] = useState('');
  const [recModern, setRecModern] = useState('');
  const [recAvoid, setRecAvoid] = useState('');
  const [recSourceId, setRecSourceId] = useState('src-who-diet');
  const [recReviewer, setRecReviewer] = useState('Ban Biên Tập');

  // New Source & Knowledge Unit
  const [srcTitle, setSrcTitle] = useState('');
  const [srcAuthor, setSrcAuthor] = useState('');
  const [srcYear, setSrcYear] = useState('2025');
  const [srcLicence, setSrcLicence] = useState<LicenceStatus>('licensed');
  const [srcNotes, setSrcNotes] = useState('');

  const [kuTitle, setKuTitle] = useState('');
  const [kuSummary, setKuSummary] = useState('');
  const [kuLayer, setKuLayer] = useState<'classic' | 'practice' | 'modern'>('modern');
  const [kuSourceId, setKuSourceId] = useState('src-who-diet');
  const [kuLocation, setKuLocation] = useState('');

  // New Food form
  const [foodName, setFoodName] = useState('');
  const [foodSci, setFoodSci] = useState('');
  const [foodCategory, setFoodCategory] = useState('Ngũ cốc');
  const [foodYinYang, setFoodYinYang] = useState(0);
  const [foodNature, setFoodNature] = useState<FoodNature>('bình');
  const [foodElement, setFoodElement] = useState<FiveElement>('thổ');
  const [foodFlavors, setFoodFlavors] = useState('Ngọt nhẹ');
  const [foodOrgans, setFoodOrgans] = useState('Tỳ, Vị');
  const [foodSeason, setFoodSeason] = useState('Quanh năm');
  const [foodCautions, setFoodCautions] = useState('');
  const [foodModern, setFoodModern] = useState('');
  const [foodSourceId, setFoodSourceId] = useState('src-who-diet');

  // New Herb form
  const [herbName, setHerbName] = useState('');
  const [herbSci, setHerbSci] = useState('');
  const [herbRisk, setHerbRisk] = useState<'low' | 'moderate' | 'high'>('moderate');
  const [herbContra, setHerbContra] = useState('');
  const [herbDrug, setHerbDrug] = useState('');
  const [herbDose, setHerbDose] = useState('');
  const [herbSourceId, setHerbSourceId] = useState('src-namduoc');

  // New Condition form
  const [condName, setCondName] = useState('');
  const [condSummary, setCondSummary] = useState('');
  const [condClassic, setCondClassic] = useState('');
  const [condPractice, setCondPractice] = useState('');
  const [condEvidence, setCondEvidence] = useState('');
  const [condDiet, setCondDiet] = useState('');
  const [condRedFlags, setCondRedFlags] = useState('');
  const [condSourceId, setCondSourceId] = useState('src-who-diet');

  // AI Draft form
  const [aiTopic, setAiTopic] = useState('');
  const [aiCondition, setAiCondition] = useState('tang-huyet-ap');
  const [selectedKuIds, setSelectedKuIds] = useState<string[]>(['ku-01', 'ku-03', 'ku-04']);

  // SEO form
  const [seoPath, setSeoPath] = useState('/');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDesc, setSeoDesc] = useState('');
  const [seoNoindex, setSeoNoindex] = useState(false);

  // Media upload
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaAlt, setMediaAlt] = useState('');

  // Monitoring & Backups
  const [monitoring, setMonitoring] = useState<MonitoringSummary | null>(null);
  const [backups, setBackups] = useState<BackupSnapshotMeta[]>([]);
  const [backupLabel, setBackupLabel] = useState('');
  const [confirmRollbackId, setConfirmRollbackId] = useState<string | null>(null);

  useEffect(() => {
    api
      .getAdminAuthStatus()
      .then((res) => setAuthMode(res.mode))
      .catch(() => setAuthMode('env_token'));
  }, []);

  const loadDashboard = useCallback(async (activeToken: string) => {
    setBusy(true);
    try {
      const [data, mon, bk] = await Promise.all([
        api.getAdminDashboard(activeToken),
        api.getAdminMonitoring(activeToken),
        api.listBackups(activeToken),
      ]);
      setDash(data);
      setMonitoring(mon);
      setBackups(bk.items);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setToken(null);
        setAuthError('Phiên quản trị đã hết hạn, vui lòng đăng nhập lại.');
      } else {
        setStatusMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Không tải được dữ liệu quản trị.' });
      }
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      loadDashboard(token);
    }
  }, [token, loadDashboard]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res =
        authMode === 'needs_setup'
          ? await api.setupAdminPassword(secretInput)
          : await api.loginAdmin(secretInput);
      setToken(res.sessionToken);
      setSecretInput('');
      setAuthMode(authMode === 'needs_setup' ? 'claimed' : authMode);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Xác thực thất bại.');
    } finally {
      setAuthBusy(false);
    }
  };

  const notify = (kind: 'ok' | 'err', text: string) => setStatusMsg({ kind, text });

  const handleReindex = async () => {
    if (!token) return;
    setBusy(true);
    try {
      const res = await api.reindexSearch(token);
      notify('ok', `Đã dựng lại chỉ mục FTS5 thành công (${res.indexed} mục đã lập chỉ mục).`);
      await loadDashboard(token);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Dựng lại chỉ mục thất bại.');
    } finally {
      setBusy(false);
    }
  };

  const handleYmylPreview = async () => {
    if (!token) return;
    try {
      const res = await api.checkYmyl(token, {
        title: artTitle,
        excerpt: artExcerpt,
        classic_section: artClassic,
        practice_section: artPractice,
        modern_section: artModern,
      });
      setYmylPreview(res);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Không kiểm tra được YMYL.');
    }
  };

  const handleCreateArticle = async (e: React.FormEvent, status: 'draft' | 'review' | 'published') => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    try {
      const res = await api.createArticle(token, {
        title: artTitle,
        excerpt: artExcerpt,
        condition_slug: artCondition,
        classic_section: artClassic,
        practice_section: artPractice,
        modern_section: artModern,
        red_flags: artRedFlags,
        source_ids: [artSourceId],
        reviewed_by: artReviewer,
        status,
      });
      notify(
        'ok',
        `Đã lưu bài viết "${res.item.title}" ở trạng thái ${res.item.status} (YMYL: ${
          res.item.ymyl_check_passed ? 'Đạt' : 'Cảnh báo'
        }).`
      );
      setArtTitle('');
      setArtExcerpt('');
      setArtClassic('');
      setArtPractice('');
      setArtModern('');
      setArtRedFlags('');
      setYmylPreview(null);
      await loadDashboard(token);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Không thể lưu bài viết.');
    } finally {
      setBusy(false);
    }
  };

  const handlePublishArticle = async (article: Article, withOverride = false) => {
    if (!token) return;
    const reviewer = (reviewers[article.id] ?? article.reviewed_by ?? '').trim();
    const override_reason = withOverride ? (overrideReasons[article.id] ?? '').trim() : undefined;

    setBusy(true);
    try {
      await api.updateArticle(token, article.id, {
        status: 'published',
        reviewed_by: reviewer,
        override_reason,
      });
      setOverrideOpenId(null);
      notify('ok', `Đã xuất bản bài "${article.title}" và ghi nhật ký kiểm duyệt.`);
      await loadDashboard(token);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 409) {
        setOverrideOpenId(article.id);
        notify(
          'err',
          'HTTP 409 — Bài không đạt bộ lọc YMYL. Muốn vượt bắt buộc nhập lý do giải trình (sẽ ghi vào nhật ký kiểm toán).'
        );
      } else {
        notify('err', err instanceof Error ? err.message : 'Không thể xuất bản bài viết.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCreateRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    try {
      const res = await api.createRecipe(token, {
        name: recName,
        servings: 2,
        prep_time_minutes: 35,
        ingredients: [{ name: 'Nguyên liệu theo mùa', amount: '1 khẩu phần', role: 'Cân bằng bữa ăn' }],
        steps: ['Sơ chế nguyên liệu sạch, nấu chín vừa lửa, nêm nhạt và dùng ấm.'],
        yin_yang_note: recYinYang,
        five_element_balance: recFiveElem,
        cooking_method: recMethod,
        who_should_avoid: recAvoid,
        season: recSeason,
        target_organs: recOrgans,
        health_goal: recGoal,
        modern_evidence_note: recModern,
        source_id: recSourceId,
        reviewed_by: recReviewer,
        reviewed_at: new Date().toISOString().slice(0, 10),
      });
      notify('ok', `Đã thêm công thức "${res.item.name}" và cập nhật chỉ mục tìm kiếm.`);
      setRecName('');
      setRecAvoid('');
      setRecYinYang('');
      setRecFiveElem('');
      setRecModern('');
      await loadDashboard(token);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Không thể tạo công thức.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    try {
      const res = await api.createFood(token, {
        name: foodName,
        scientific_name: foodSci,
        category: foodCategory,
        yin_yang_score: foodYinYang,
        nature: foodNature,
        flavors: foodFlavors,
        five_element: foodElement,
        organs: foodOrgans,
        season: foodSeason,
        nutrition: { key_nutrients: ['Chất xơ', 'Khoáng chất tự nhiên'] },
        cautions: foodCautions,
        modern_evidence_note: foodModern,
        source_id: foodSourceId,
        reviewed_by: 'Ban Biên Tập',
        reviewed_at: new Date().toISOString().slice(0, 10),
      });
      notify('ok', `Đã thêm thực phẩm "${res.item.name}" vào thư viện và chỉ mục tìm kiếm.`);
      setFoodName('');
      setFoodSci('');
      setFoodCautions('');
      setFoodModern('');
      await loadDashboard(token);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Không thể thêm thực phẩm.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateHerb = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    try {
      const res = await api.createHerb(token, {
        name: herbName,
        scientific_name: herbSci,
        category: 'Dược thảo',
        yin_yang_score: 0,
        nature: 'bình',
        flavors: 'Ngọt nhẹ',
        five_element: 'mộc',
        organs: 'Can, Tỳ',
        season: 'Quanh năm',
        nutrition: { key_nutrients: [] },
        cautions: herbContra,
        modern_evidence_note: 'Cần tiếp tục theo dõi nghiên cứu lâm sàng.',
        risk_level: herbRisk,
        contraindications: herbContra,
        drug_interactions: herbDrug,
        max_dose_note: herbDose,
        source_id: herbSourceId,
        reviewed_by: 'Ban Biên Tập (Chờ dược sĩ rà soát)',
        reviewed_at: new Date().toISOString().slice(0, 10),
      });
      notify('ok', `Đã thêm dược thảo "${res.item.name}" (rủi ro: ${res.item.risk_level}).`);
      setHerbName('');
      setHerbSci('');
      setHerbContra('');
      setHerbDrug('');
      setHerbDose('');
      await loadDashboard(token);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Không thể thêm dược thảo.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCondition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    try {
      const res = await api.createCondition(token, {
        name: condName,
        summary: condSummary,
        classic_view: condClassic,
        practice_view: condPractice,
        evidence_summary: condEvidence,
        diet_principles: condDiet,
        red_flags: condRedFlags,
        source_id: condSourceId,
        reviewed_by: 'Ban Biên Tập',
        reviewed_at: new Date().toISOString().slice(0, 10),
      });
      notify('ok', `Đã thêm chuyên đề bệnh lý "${res.item.name}" (kèm dấu hiệu cần khám ngay).`);
      setCondName('');
      setCondSummary('');
      setCondClassic('');
      setCondPractice('');
      setCondEvidence('');
      setCondDiet('');
      setCondRedFlags('');
      await loadDashboard(token);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Không thể thêm chủ đề bệnh lý.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    try {
      const res = await api.createBackup(token, backupLabel || 'Sao lưu thủ công từ CMS');
      notify('ok', `Đã tạo mốc sao lưu "${res.item.label}" (${res.item.id}).`);
      setBackupLabel('');
      await loadDashboard(token);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Không tạo được bản sao lưu.');
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreBackup = async (id: string) => {
    if (!token) return;
    setBusy(true);
    try {
      const res = await api.restoreBackup(token, id);
      setConfirmRollbackId(null);
      notify(
        'ok',
        `Đã khôi phục (Rollback) về mốc "${res.restored.label}" và dựng lại ${res.indexed} mục chỉ mục FTS5.`
      );
      await loadDashboard(token);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Khôi phục thất bại.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportBackupJson = async () => {
    if (!token) return;
    setBusy(true);
    try {
      const payload = await api.exportBackup(token);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bepthucduong-backup-${payload.exported_at.slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify('ok', 'Đã xuất và tải xuống tệp sao lưu JSON toàn bộ dữ liệu.');
      await loadDashboard(token);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Không xuất được tệp sao lưu.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    try {
      const res = await api.createSource(token, {
        type: 'modern_book',
        title: srcTitle,
        author: srcAuthor,
        year: srcYear,
        era: 'Hiện đại',
        licence_status: srcLicence,
        notes: srcNotes,
        url: '',
      });
      notify('ok', `Đã thêm nguồn "${res.item.title}" (${res.item.licence_status}).`);
      setSrcTitle('');
      setSrcAuthor('');
      setSrcNotes('');
      await loadDashboard(token);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Không thể thêm nguồn.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateKnowledgeUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    try {
      const res = await api.createKnowledgeUnit(token, {
        title: kuTitle,
        summary: kuSummary,
        layer: kuLayer,
        source_id: kuSourceId,
        location: kuLocation,
        master_slug: '',
        reviewed_by: 'Ban Biên Tập',
        reviewed_at: new Date().toISOString().slice(0, 10),
      });
      notify('ok', `Đã lưu đơn vị tri thức "${res.item.title}".`);
      setKuTitle('');
      setKuSummary('');
      setKuLocation('');
      await loadDashboard(token);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Không thể thêm đơn vị tri thức.');
    } finally {
      setBusy(false);
    }
  };

  const handleRunAiDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    try {
      const res = await api.runAiDraft(token, {
        topic: aiTopic,
        condition_slug: aiCondition,
        knowledge_unit_ids: selectedKuIds,
      });
      notify(
        'ok',
        `Trợ lý AI đã tạo bản nháp "${res.article.title}" ở trạng thái CHỜ DUYỆT (review). Chưa xuất bản công khai.`
      );
      setAiTopic('');
      await loadDashboard(token);
      setTab('articles');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Không chạy được trợ lý AI.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    try {
      await api.upsertSeo(token, {
        path: seoPath,
        title: seoTitle,
        description: seoDesc,
        canonical_url: `https://bepthucduong.org${seoPath}`,
        noindex: seoNoindex,
        schema_type: 'WebPage',
      });
      notify('ok', `Đã cập nhật SEO/GEO cho đường dẫn ${seoPath}.`);
      await loadDashboard(token);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Không cập nhật được SEO.');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !mediaFile) return;
    setBusy(true);
    try {
      const res = await api.uploadMedia(token, mediaFile, mediaAlt);
      notify('ok', `Đã kiểm tra magic byte và lưu ảnh ${res.item.filename} (${res.item.mime_type}).`);
      setMediaFile(null);
      setMediaAlt('');
      await loadDashboard(token);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Tải ảnh thất bại.');
    } finally {
      setBusy(false);
    }
  };

  // ---------- AUTH GATE VIEW ----------
  if (!token) {
    return (
      <div className="max-w-lg mx-auto px-6 py-16 space-y-6">
        <div className="bg-white border border-[#DDD7CA] rounded-md p-8 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-[#57534A]">
              <Lock className="w-3.5 h-3.5 text-[#1B4D3E]" />
              <span>KHU QUẢN TRỊ BIÊN TẬP (NOINDEX)</span>
            </div>
            <h1 className="font-serif text-3xl font-semibold text-[#1B1A17]">
              {authMode === 'needs_setup' ? 'Thiết lập mật khẩu quản trị lần đầu' : 'Đăng nhập quản trị viên'}
            </h1>
            <p className="text-xs text-[#57534A] leading-relaxed">
              {authMode === 'needs_setup'
                ? 'Biến môi trường ADMIN_TOKEN chưa được đặt trên môi trường xem trước này. Hãy đặt mật khẩu quản trị (tối thiểu 8 ký tự) để khoá quyền truy cập; khi triển khai chính thức, hãy cấu hình ADMIN_TOKEN trong Settings > Secrets.'
                : 'Phiên đăng nhập chỉ lưu trong bộ nhớ React (không lưu localStorage/cookie). Nhập sai quá 10 lần sẽ bị giới hạn IP (HTTP 429).'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-secret" className="block text-xs font-medium text-[#1B1A17]">
                {authMode === 'needs_setup' ? 'Mật khẩu quản trị mới (≥ 8 ký tự)' : 'ADMIN_TOKEN hoặc Mật khẩu quản trị'}
              </label>
              <input
                id="admin-secret"
                type="password"
                required
                minLength={authMode === 'needs_setup' ? 8 : 1}
                value={secretInput}
                onChange={(e) => setSecretInput(e.target.value)}
                placeholder="Nhập mã xác thực…"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F8F6F1] border border-[#CFC8B9] focus:border-[#1B4D3E] focus:outline-none rounded-md"
              />
            </div>

            {authError && (
              <div className="p-3 bg-[#FDF2F0] border border-[#E6B8AF] rounded text-xs text-[#8C2D19]">{authError}</div>
            )}

            <button
              type="submit"
              disabled={authBusy || authMode === 'loading'}
              className="w-full py-2.5 text-sm font-medium text-white bg-[#1B4D3E] hover:bg-[#143B2F] rounded-md cursor-pointer disabled:opacity-50"
            >
              {authBusy
                ? 'Đang xác thực…'
                : authMode === 'needs_setup'
                ? 'Thiết lập & mở Khu quản trị'
                : 'Đăng nhập'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="text-xs text-[#57534A] hover:text-[#1B1A17] cursor-pointer"
          >
            ← Quay lại trang công khai
          </button>
        </div>
      </div>
    );
  }

  const TABS: Array<{ id: AdminTab; label: string }> = [
    { id: 'overview', label: 'Tổng quan' },
    { id: 'articles', label: 'Bài viết' },
    { id: 'recipes', label: 'Công thức' },
    { id: 'foods', label: 'Thực phẩm' },
    { id: 'herbs', label: 'Dược thảo' },
    { id: 'conditions', label: 'Bệnh lý' },
    { id: 'sources', label: 'Nguồn & Tri thức' },
    { id: 'ai', label: 'Trợ lý AI' },
    { id: 'seo', label: 'SEO / GEO' },
    { id: 'media', label: 'Ảnh' },
    { id: 'audit', label: 'Nhật ký' },
    { id: 'backup', label: 'Giám sát & Sao lưu' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DDD7CA] pb-4">
        <div>
          <div className="text-xs font-mono text-[#57534A]">CMS BEPTHUCDUONG.ORG · NOINDEX</div>
          <h1 className="font-serif text-3xl font-semibold text-[#1B1A17]">Khu quản trị biên tập &amp; Kiểm duyệt YMYL</h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={handleReindex}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#1B1A17] bg-white border border-[#CFC8B9] hover:border-[#1B4D3E] rounded-md cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Dựng lại chỉ mục FTS5</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setToken(null);
              setDash(null);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#8C2D19] bg-white border border-[#E6B8AF] hover:bg-[#FDF2F0] rounded-md cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-4 rounded-md border text-sm flex items-center justify-between gap-4 ${
            statusMsg.kind === 'ok'
              ? 'bg-[#EEF5F1] border-[#9EC5B3] text-[#143B2F]'
              : 'bg-[#FDF2F0] border-[#E6B8AF] text-[#8C2D19]'
          }`}
        >
          <span>{statusMsg.text}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="text-xs underline shrink-0 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Segmented Navigation Bar */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-[#E5E0D5] rounded-md">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id ? 'bg-white text-[#1B1A17] shadow-xs' : 'text-[#57534A] hover:text-[#1B1A17]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {!dash ? (
        <div className="py-12 text-sm text-[#57534A]">Đang tải dữ liệu quản trị…</div>
      ) : (
        <>
          {/* TAB: OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  ['Bài viết', dash.articles.length],
                  ['Công thức', dash.recipes.length],
                  ['Thực phẩm', dash.foods.length],
                  ['Dược thảo', dash.herbs.length],
                  ['Nguồn trích dẫn', dash.sources.length],
                  ['Đơn vị tri thức', dash.knowledgeUnits.length],
                  ['Tác vụ AI hôm nay', `${dash.ai.usedToday}/${dash.ai.dailyLimit}`],
                  ['Nhật ký kiểm toán', dash.auditLogs.length],
                ].map(([label, val]) => (
                  <div key={String(label)} className="bg-white border border-[#DDD7CA] rounded-md p-5">
                    <div className="text-xs text-[#57534A]">{label}</div>
                    <div className="font-mono text-2xl font-semibold text-[#1B1A17] tabular-nums mt-1">{val}</div>
                  </div>
                ))}
              </div>

              <div className="bg-[#FDF7EC] border border-[#DFC48C] rounded-md p-5 text-sm text-[#563109] space-y-1.5">
                <div className="font-semibold">Quy tắc khoá an toàn đang bật trên máy chủ:</div>
                <p>
                  • Mọi bài viết xuất bản đều yêu cầu <strong>Người rà soát</strong> và vượt bộ lọc YMYL (hoặc giải
                  trình ngoại lệ ghi nhật ký).
                </p>
                <p>
                  • Trợ lý AI chỉ nạp <strong>knowledge_units</strong> đã chọn, xuất ra trạng thái <strong>review</strong>,
                  không bao giờ tự xuất bản.
                </p>
                <p>• Mọi ảnh tải lên đều được kiểm tra magic byte (PNG, JPEG, WebP, GIF) trước khi lưu trữ.</p>
              </div>
            </div>
          )}

          {/* TAB: ARTICLES */}
          {tab === 'articles' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-4">
                <h2 className="font-serif text-2xl font-semibold text-[#1B1A17]">
                  Danh sách bài viết &amp; Hàng chờ kiểm duyệt ({dash.articles.length})
                </h2>

                <div className="space-y-4">
                  {dash.articles.map((art) => {
                    const reviewerVal = reviewers[art.id] ?? art.reviewed_by ?? '';
                    const canDirectPublish = Boolean(reviewerVal.trim()) && art.ymyl_check_passed;

                    return (
                      <div key={art.id} className="bg-white border border-[#DDD7CA] rounded-md p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-mono text-[#57534A]">
                            TRẠNG THÁI: <strong className="text-[#1B1A17]">{art.status.toUpperCase()}</strong> · YMYL:{' '}
                            <strong className={art.ymyl_check_passed ? 'text-[#1B4D3E]' : 'text-[#8C2D19]'}>
                              {art.ymyl_check_passed ? 'ĐẠT' : `VI PHẠM (${art.ymyl_violations.length})`}
                            </strong>
                          </span>
                          <span className="text-[#57534A] tabular-nums">{art.updated_at.slice(0, 10)}</span>
                        </div>

                        <h3 className="font-serif text-xl font-semibold text-[#1B1A17]">{art.title}</h3>
                        <p className="text-xs text-[#4A463E]">{art.excerpt}</p>

                        {!art.ymyl_check_passed && art.ymyl_violations.length > 0 && (
                          <div className="p-3 bg-[#FDF2F0] border border-[#E6B8AF] rounded text-xs text-[#8C2D19] space-y-1">
                            <div className="font-semibold flex items-center gap-1.5">
                              <ShieldAlert className="w-3.5 h-3.5" />
                              Cảnh báo bộ lọc YMYL:
                            </div>
                            {art.ymyl_violations.map((v, i) => (
                              <div key={i}>
                                • Cụm từ &ldquo;{v.phrase}&rdquo;: {v.reason}
                              </div>
                            ))}
                          </div>
                        )}

                        {art.status !== 'published' && (
                          <div className="pt-3 border-t border-[#ECE8DF] space-y-3">
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                value={reviewerVal}
                                onChange={(e) => setReviewers((p) => ({ ...p, [art.id]: e.target.value }))}
                                placeholder="Tên Người rà soát (bắt buộc trước khi xuất bản)…"
                                className="flex-1 px-3 py-1.5 text-xs bg-[#F8F6F1] border border-[#CFC8B9] rounded"
                              />
                              <button
                                type="button"
                                disabled={!reviewerVal.trim() || busy}
                                onClick={() => handlePublishArticle(art, false)}
                                title={
                                  !reviewerVal.trim()
                                    ? 'Bị khoá: chưa nhập Người rà soát'
                                    : !art.ymyl_check_passed
                                    ? 'YMYL chưa đạt (sẽ trả HTTP 409)'
                                    : 'Xuất bản bài viết'
                                }
                                className={`px-4 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                                  canDirectPublish
                                    ? 'bg-[#1B4D3E] text-white hover:bg-[#143B2F]'
                                    : 'bg-[#7C4D1E] text-white hover:bg-[#623C16]'
                                }`}
                              >
                                {canDirectPublish ? 'Xuất bản' : 'Thử duyệt (kiểm tra 409)'}
                              </button>
                            </div>

                            {overrideOpenId === art.id && (
                              <div className="p-3 bg-[#FDF7EC] border border-[#DFC48C] rounded space-y-2 text-xs">
                                <div className="font-semibold text-[#6B3F0E]">
                                  Vượt bộ lọc YMYL (yêu cầu giải trình ghi vào nhật ký kiểm toán):
                                </div>
                                <input
                                  type="text"
                                  value={overrideReasons[art.id] ?? ''}
                                  onChange={(e) => setOverrideReasons((p) => ({ ...p, [art.id]: e.target.value }))}
                                  placeholder="Nhập lý do chuyên môn (VD: trích dẫn để phản biện)…"
                                  className="w-full px-3 py-1.5 bg-white border border-[#DFC48C] rounded"
                                />
                                <button
                                  type="button"
                                  disabled={!(overrideReasons[art.id] ?? '').trim() || busy}
                                  onClick={() => handlePublishArticle(art, true)}
                                  className="px-3.5 py-1.5 bg-[#8C2D19] text-white rounded text-xs font-medium cursor-pointer disabled:opacity-40"
                                >
                                  Xác nhận vượt YMYL &amp; Ghi nhật ký
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Create new 3-layer article */}
              <div className="lg:col-span-5 bg-white border border-[#DDD7CA] rounded-md p-6 space-y-4 self-start">
                <h2 className="font-serif text-xl font-semibold text-[#1B1A17]">Soạn bài viết mới (3 lớp)</h2>
                <form onSubmit={(e) => handleCreateArticle(e, 'review')} className="space-y-3 text-xs">
                  <input
                    required
                    value={artTitle}
                    onChange={(e) => setArtTitle(e.target.value)}
                    placeholder="Tiêu đề bài viết *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <textarea
                    required
                    rows={2}
                    value={artExcerpt}
                    onChange={(e) => setArtExcerpt(e.target.value)}
                    placeholder="Tóm tắt ngắn *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={artCondition}
                      onChange={(e) => setArtCondition(e.target.value)}
                      className="px-2.5 py-2 border border-[#CFC8B9] rounded bg-white"
                    >
                      {dash.conditions.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={artSourceId}
                      onChange={(e) => setArtSourceId(e.target.value)}
                      className="px-2.5 py-2 border border-[#CFC8B9] rounded bg-white"
                    >
                      {dash.sources.map((s) => (
                        <option key={s.id} value={s.id}>
                          Nguồn: {s.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    required
                    rows={2}
                    value={artClassic}
                    onChange={(e) => setArtClassic(e.target.value)}
                    placeholder="Lớp 1: Theo y văn cổ *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <textarea
                    required
                    rows={2}
                    value={artPractice}
                    onChange={(e) => setArtPractice(e.target.value)}
                    placeholder="Lớp 2: Theo thực hành thực dưỡng *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <textarea
                    required
                    rows={2}
                    value={artModern}
                    onChange={(e) => setArtModern(e.target.value)}
                    placeholder="Lớp 3: Bằng chứng y học hiện đại *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <textarea
                    required
                    rows={2}
                    value={artRedFlags}
                    onChange={(e) => setArtRedFlags(e.target.value)}
                    placeholder="Dấu hiệu cần đi khám bác sĩ (red flags) *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <input
                    value={artReviewer}
                    onChange={(e) => setArtReviewer(e.target.value)}
                    placeholder="Người rà soát (bắt buộc nếu xuất bản ngay)"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />

                  {ymylPreview && (
                    <div
                      className={`p-3 rounded border ${
                        ymylPreview.passed
                          ? 'bg-[#EEF5F1] border-[#9EC5B3] text-[#143B2F]'
                          : 'bg-[#FDF2F0] border-[#E6B8AF] text-[#8C2D19]'
                      }`}
                    >
                      {ymylPreview.passed
                        ? 'Kiểm tra YMYL: Đạt chuẩn an toàn.'
                        : `Phát hiện ${ymylPreview.violations.length} cụm từ cấm: ${ymylPreview.violations
                            .map((v) => v.phrase)
                            .join(', ')}`}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleYmylPreview}
                      className="px-3 py-2 border border-[#CFC8B9] rounded text-[#1B1A17] hover:border-[#1B4D3E] cursor-pointer"
                    >
                      Kiểm tra YMYL
                    </button>
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-4 py-2 bg-[#1B4D3E] text-white rounded font-medium cursor-pointer disabled:opacity-50"
                    >
                      Lưu chờ duyệt (Review)
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* TAB: RECIPES */}
          {tab === 'recipes' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-6 space-y-3">
                <h2 className="font-serif text-2xl font-semibold">Công thức hiện có ({dash.recipes.length})</h2>
                <div className="divide-y divide-[#DDD7CA] bg-white border border-[#DDD7CA] rounded-md">
                  {dash.recipes.map((r) => (
                    <div key={r.id} className="p-4 space-y-1 text-xs">
                      <div className="font-serif text-lg font-semibold text-[#1B1A17]">{r.name}</div>
                      <div className="text-[#57534A]">
                        Mùa {r.season} · {r.cooking_method} · Nguồn: {r.source_id}
                      </div>
                      <div className="text-[#6B3F0E]">Tránh/thận trọng: {r.who_should_avoid}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6 bg-white border border-[#DDD7CA] rounded-md p-6 space-y-4">
                <h2 className="font-serif text-xl font-semibold">Thêm công thức mới</h2>
                <p className="text-xs text-[#57534A]">
                  Quy tắc bắt buộc: phải điền <strong>Đối tượng cần tránh (who_should_avoid)</strong> và chọn ít nhất
                  một nguồn tham chiếu.
                </p>
                <form onSubmit={handleCreateRecipe} className="space-y-3 text-xs">
                  <input
                    required
                    value={recName}
                    onChange={(e) => setRecName(e.target.value)}
                    placeholder="Tên công thức *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={recSeason}
                      onChange={(e) => setRecSeason(e.target.value)}
                      placeholder="Mùa (Xuân/Hạ/Thu/Đông)"
                      className="px-3 py-2 border border-[#CFC8B9] rounded"
                    />
                    <input
                      value={recOrgans}
                      onChange={(e) => setRecOrgans(e.target.value)}
                      placeholder="Tạng phủ"
                      className="px-3 py-2 border border-[#CFC8B9] rounded"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={recGoal}
                      onChange={(e) => setRecGoal(e.target.value)}
                      placeholder="Mục tiêu sức khoẻ"
                      className="px-3 py-2 border border-[#CFC8B9] rounded"
                    />
                    <input
                      value={recMethod}
                      onChange={(e) => setRecMethod(e.target.value)}
                      placeholder="Phương pháp nấu"
                      className="px-3 py-2 border border-[#CFC8B9] rounded"
                    />
                  </div>
                  <textarea
                    required
                    rows={2}
                    value={recYinYang}
                    onChange={(e) => setRecYinYang(e.target.value)}
                    placeholder="Giải thích cân bằng Âm Dương *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <textarea
                    required
                    rows={2}
                    value={recFiveElem}
                    onChange={(e) => setRecFiveElem(e.target.value)}
                    placeholder="Phối hợp Ngũ Hành *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <textarea
                    required
                    rows={2}
                    value={recModern}
                    onChange={(e) => setRecModern(e.target.value)}
                    placeholder="Đối chiếu dinh dưỡng hiện đại *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <textarea
                    required
                    rows={2}
                    value={recAvoid}
                    onChange={(e) => setRecAvoid(e.target.value)}
                    placeholder="BẮT BUỘC: Đối tượng cần tránh hoặc thận trọng (who_should_avoid) *"
                    className="w-full px-3 py-2 border border-[#DFC48C] bg-[#FDF7EC] rounded"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={recSourceId}
                      onChange={(e) => setRecSourceId(e.target.value)}
                      className="px-2.5 py-2 border border-[#CFC8B9] rounded bg-white"
                    >
                      {dash.sources.map((s) => (
                        <option key={s.id} value={s.id}>
                          Nguồn: {s.title}
                        </option>
                      ))}
                    </select>
                    <input
                      value={recReviewer}
                      onChange={(e) => setRecReviewer(e.target.value)}
                      placeholder="Người rà soát"
                      className="px-3 py-2 border border-[#CFC8B9] rounded"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-5 py-2 bg-[#1B4D3E] text-white rounded font-medium cursor-pointer disabled:opacity-50"
                  >
                    Lưu công thức
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB: FOODS */}
          {tab === 'foods' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-3">
                <h2 className="font-serif text-2xl font-semibold">Thư viện thực phẩm ({dash.foods.length})</h2>
                <div className="divide-y divide-[#DDD7CA] bg-white border border-[#DDD7CA] rounded-md max-h-[640px] overflow-y-auto">
                  {dash.foods.map((f) => (
                    <div key={f.id} className="p-4 text-xs space-y-1">
                      <div className="flex flex-wrap justify-between gap-2">
                        <strong className="font-serif text-base text-[#1B1A17]">{f.name}</strong>
                        <span className="font-mono text-[#57534A] tabular-nums">
                          {f.category} · Hành {f.five_element} · Tính {f.nature} ({f.yin_yang_score > 0 ? `+${f.yin_yang_score}` : f.yin_yang_score})
                        </span>
                      </div>
                      <div className="text-[#57534A]">{f.modern_evidence_note}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 bg-white border border-[#DDD7CA] rounded-md p-6 space-y-4 self-start">
                <h2 className="font-serif text-xl font-semibold">Thêm thực phẩm mới</h2>
                <form onSubmit={handleCreateFood} className="space-y-3 text-xs">
                  <input
                    required
                    value={foodName}
                    onChange={(e) => setFoodName(e.target.value)}
                    placeholder="Tên thực phẩm *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={foodSci}
                      onChange={(e) => setFoodSci(e.target.value)}
                      placeholder="Tên khoa học"
                      className="px-3 py-2 border border-[#CFC8B9] rounded"
                    />
                    <input
                      value={foodCategory}
                      onChange={(e) => setFoodCategory(e.target.value)}
                      placeholder="Nhóm (Ngũ cốc, Đậu hạt, Rau củ…)"
                      className="px-3 py-2 border border-[#CFC8B9] rounded"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={foodNature}
                      onChange={(e) => setFoodNature(e.target.value as FoodNature)}
                      className="px-2 py-2 border border-[#CFC8B9] rounded bg-white"
                    >
                      <option value="hàn">Tính: Hàn</option>
                      <option value="lương">Tính: Lương</option>
                      <option value="bình">Tính: Bình</option>
                      <option value="ôn">Tính: Ôn</option>
                      <option value="nhiệt">Tính: Nhiệt</option>
                    </select>
                    <select
                      value={foodElement}
                      onChange={(e) => setFoodElement(e.target.value as FiveElement)}
                      className="px-2 py-2 border border-[#CFC8B9] rounded bg-white"
                    >
                      <option value="mộc">Hành: Mộc</option>
                      <option value="hỏa">Hành: Hỏa</option>
                      <option value="thổ">Hành: Thổ</option>
                      <option value="kim">Hành: Kim</option>
                      <option value="thủy">Hành: Thủy</option>
                    </select>
                    <input
                      type="number"
                      min={-5}
                      max={5}
                      value={foodYinYang}
                      onChange={(e) => setFoodYinYang(Number(e.target.value))}
                      placeholder="Điểm Âm Dương (-5..+5)"
                      className="px-2 py-2 border border-[#CFC8B9] rounded"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      value={foodFlavors}
                      onChange={(e) => setFoodFlavors(e.target.value)}
                      placeholder="Vị (Ngọt/Đắng…)"
                      className="px-2.5 py-2 border border-[#CFC8B9] rounded"
                    />
                    <input
                      value={foodOrgans}
                      onChange={(e) => setFoodOrgans(e.target.value)}
                      placeholder="Quy kinh"
                      className="px-2.5 py-2 border border-[#CFC8B9] rounded"
                    />
                    <input
                      value={foodSeason}
                      onChange={(e) => setFoodSeason(e.target.value)}
                      placeholder="Mùa"
                      className="px-2.5 py-2 border border-[#CFC8B9] rounded"
                    />
                  </div>
                  <textarea
                    required
                    rows={2}
                    value={foodModern}
                    onChange={(e) => setFoodModern(e.target.value)}
                    placeholder="Đối chiếu dinh dưỡng hiện đại *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <textarea
                    required
                    rows={2}
                    value={foodCautions}
                    onChange={(e) => setFoodCautions(e.target.value)}
                    placeholder="Lưu ý an toàn / đối tượng cần thận trọng *"
                    className="w-full px-3 py-2 border border-[#DFC48C] bg-[#FDF7EC] rounded"
                  />
                  <select
                    value={foodSourceId}
                    onChange={(e) => setFoodSourceId(e.target.value)}
                    className="w-full px-2.5 py-2 border border-[#CFC8B9] rounded bg-white"
                  >
                    {dash.sources.map((s) => (
                      <option key={s.id} value={s.id}>
                        Nguồn: {s.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-5 py-2 bg-[#1B4D3E] text-white rounded font-medium cursor-pointer disabled:opacity-50"
                  >
                    Lưu thực phẩm
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB: HERBS */}
          {tab === 'herbs' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-6 space-y-3">
                <h2 className="font-serif text-2xl font-semibold">Danh mục dược thảo ({dash.herbs.length})</h2>
                <div className="divide-y divide-[#DDD7CA] bg-white border border-[#DDD7CA] rounded-md">
                  {dash.herbs.map((h) => (
                    <div key={h.id} className="p-4 text-xs space-y-1">
                      <div className="flex justify-between gap-2">
                        <strong className="font-serif text-lg text-[#1B1A17]">{h.name}</strong>
                        <span className="font-mono uppercase text-[#8C2D19]">risk: {h.risk_level}</span>
                      </div>
                      <div className="text-[#57534A]">Chống chỉ định: {h.contraindications}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6 bg-white border border-[#DDD7CA] rounded-md p-6 space-y-4 self-start">
                <h2 className="font-serif text-xl font-semibold">Thêm dược thảo (bắt buộc risk_level &amp; chống chỉ định)</h2>
                <form onSubmit={handleCreateHerb} className="space-y-3 text-xs">
                  <input
                    required
                    value={herbName}
                    onChange={(e) => setHerbName(e.target.value)}
                    placeholder="Tên dược thảo *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <input
                    value={herbSci}
                    onChange={(e) => setHerbSci(e.target.value)}
                    placeholder="Tên khoa học"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={herbRisk}
                      onChange={(e) => setHerbRisk(e.target.value as 'low' | 'moderate' | 'high')}
                      className="px-2.5 py-2 border border-[#CFC8B9] rounded bg-white"
                    >
                      <option value="low">Rủi ro: Thấp (low)</option>
                      <option value="moderate">Rủi ro: Trung bình (moderate)</option>
                      <option value="high">Rủi ro: Cao (high)</option>
                    </select>
                    <select
                      value={herbSourceId}
                      onChange={(e) => setHerbSourceId(e.target.value)}
                      className="px-2.5 py-2 border border-[#CFC8B9] rounded bg-white"
                    >
                      {dash.sources.map((s) => (
                        <option key={s.id} value={s.id}>
                          Nguồn: {s.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    required
                    rows={2}
                    value={herbContra}
                    onChange={(e) => setHerbContra(e.target.value)}
                    placeholder="Chống chỉ định (thai kỳ, cho con bú, suy gan/thận…) *"
                    className="w-full px-3 py-2 border border-[#DFC48C] bg-[#FDF7EC] rounded"
                  />
                  <textarea
                    rows={2}
                    value={herbDrug}
                    onChange={(e) => setHerbDrug(e.target.value)}
                    placeholder="Tương tác thuốc (chống đông, huyết áp…)"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <input
                    value={herbDose}
                    onChange={(e) => setHerbDose(e.target.value)}
                    placeholder="Ghi chú liều tham khảo tối đa"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-5 py-2 bg-[#1B4D3E] text-white rounded font-medium cursor-pointer"
                  >
                    Lưu dược thảo
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB: CONDITIONS */}
          {tab === 'conditions' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-6 space-y-3">
                <h2 className="font-serif text-2xl font-semibold">Chuyên đề phòng bệnh mạn tính ({dash.conditions.length})</h2>
                <div className="divide-y divide-[#DDD7CA] bg-white border border-[#DDD7CA] rounded-md">
                  {dash.conditions.map((c) => (
                    <div key={c.id} className="p-4 text-xs space-y-1.5">
                      <div className="font-serif text-lg font-semibold text-[#1B1A17]">{c.name}</div>
                      <p className="text-[#4A463E]">{c.summary}</p>
                      <div className="text-[#8C2D19]">Dấu hiệu đi khám ngay: {c.red_flags}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6 bg-white border border-[#DDD7CA] rounded-md p-6 space-y-4 self-start">
                <h2 className="font-serif text-xl font-semibold">Thêm chủ đề phòng bệnh (bắt buộc 3 lớp &amp; red flags)</h2>
                <form onSubmit={handleCreateCondition} className="space-y-3 text-xs">
                  <input
                    required
                    value={condName}
                    onChange={(e) => setCondName(e.target.value)}
                    placeholder="Tên chuyên đề bệnh lý *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <textarea
                    required
                    rows={2}
                    value={condSummary}
                    onChange={(e) => setCondSummary(e.target.value)}
                    placeholder="Tóm tắt phạm vi phòng bệnh *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <textarea
                    required
                    rows={2}
                    value={condClassic}
                    onChange={(e) => setCondClassic(e.target.value)}
                    placeholder="Lớp 1: Theo y văn cổ *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <textarea
                    required
                    rows={2}
                    value={condPractice}
                    onChange={(e) => setCondPractice(e.target.value)}
                    placeholder="Lớp 2: Theo thực hành thực dưỡng *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <textarea
                    required
                    rows={2}
                    value={condEvidence}
                    onChange={(e) => setCondEvidence(e.target.value)}
                    placeholder="Lớp 3: Bằng chứng y học hiện đại *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <textarea
                    required
                    rows={2}
                    value={condDiet}
                    onChange={(e) => setCondDiet(e.target.value)}
                    placeholder="Nguyên tắc ăn uống thực hành *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <textarea
                    required
                    rows={2}
                    value={condRedFlags}
                    onChange={(e) => setCondRedFlags(e.target.value)}
                    placeholder="BẮT BUỘC: Dấu hiệu cần đi khám bác sĩ ngay (red_flags) *"
                    className="w-full px-3 py-2 border border-[#E6B8AF] bg-[#FDF2F0] rounded"
                  />
                  <select
                    value={condSourceId}
                    onChange={(e) => setCondSourceId(e.target.value)}
                    className="w-full px-2.5 py-2 border border-[#CFC8B9] rounded bg-white"
                  >
                    {dash.sources.map((s) => (
                      <option key={s.id} value={s.id}>
                        Nguồn: {s.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-5 py-2 bg-[#1B4D3E] text-white rounded font-medium cursor-pointer disabled:opacity-50"
                  >
                    Lưu chuyên đề bệnh lý
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB: SOURCES & KNOWLEDGE UNITS */}
          {tab === 'sources' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white border border-[#DDD7CA] rounded-md p-6 space-y-4">
                <h2 className="font-serif text-xl font-semibold">Thêm nguồn tham chiếu ({dash.sources.length})</h2>
                <form onSubmit={handleCreateSource} className="space-y-3 text-xs">
                  <input
                    required
                    value={srcTitle}
                    onChange={(e) => setSrcTitle(e.target.value)}
                    placeholder="Tên sách / bài báo khoa học *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      value={srcAuthor}
                      onChange={(e) => setSrcAuthor(e.target.value)}
                      placeholder="Tác giả *"
                      className="px-3 py-2 border border-[#CFC8B9] rounded"
                    />
                    <input
                      value={srcYear}
                      onChange={(e) => setSrcYear(e.target.value)}
                      placeholder="Năm / Niên đại"
                      className="px-3 py-2 border border-[#CFC8B9] rounded"
                    />
                  </div>
                  <select
                    value={srcLicence}
                    onChange={(e) => setSrcLicence(e.target.value as LicenceStatus)}
                    className="w-full px-2.5 py-2 border border-[#CFC8B9] rounded bg-white"
                  >
                    <option value="public_domain">public_domain (Nguyên tác cổ công cộng)</option>
                    <option value="licensed">licensed (Tài liệu mở / có phép)</option>
                    <option value="copyrighted">copyrighted (Còn bản quyền — chỉ tóm tắt ý)</option>
                    <option value="unknown">unknown (Chưa rõ — cấm trích dài)</option>
                  </select>
                  <textarea
                    rows={2}
                    value={srcNotes}
                    onChange={(e) => setSrcNotes(e.target.value)}
                    placeholder="Ghi chú bản quyền & cách trích dẫn"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <button type="submit" disabled={busy} className="px-4 py-2 bg-[#1B4D3E] text-white rounded font-medium cursor-pointer">
                    Lưu nguồn
                  </button>
                </form>
              </div>

              <div className="bg-white border border-[#DDD7CA] rounded-md p-6 space-y-4">
                <h2 className="font-serif text-xl font-semibold">
                  Thêm Đơn vị tri thức tự viết ({dash.knowledgeUnits.length})
                </h2>
                <form onSubmit={handleCreateKnowledgeUnit} className="space-y-3 text-xs">
                  <input
                    required
                    value={kuTitle}
                    onChange={(e) => setKuTitle(e.target.value)}
                    placeholder="Tiêu đề đơn vị tri thức *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <textarea
                    required
                    rows={3}
                    value={kuSummary}
                    onChange={(e) => setKuSummary(e.target.value)}
                    placeholder="Tóm tắt tự diễn đạt (không sao chép sách bản quyền) *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={kuLayer}
                      onChange={(e) => setKuLayer(e.target.value as 'classic' | 'practice' | 'modern')}
                      className="px-2.5 py-2 border border-[#CFC8B9] rounded bg-white"
                    >
                      <option value="classic">Lớp: Theo y văn cổ</option>
                      <option value="practice">Lớp: Thực hành thực dưỡng</option>
                      <option value="modern">Lớp: Bằng chứng hiện đại</option>
                    </select>
                    <select
                      value={kuSourceId}
                      onChange={(e) => setKuSourceId(e.target.value)}
                      className="px-2.5 py-2 border border-[#CFC8B9] rounded bg-white"
                    >
                      {dash.sources.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    value={kuLocation}
                    onChange={(e) => setKuLocation(e.target.value)}
                    placeholder="Chương / Trang / DOI"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <button type="submit" disabled={busy} className="px-4 py-2 bg-[#1B4D3E] text-white rounded font-medium cursor-pointer">
                    Lưu đơn vị tri thức
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB: AI EDITORIAL ASSISTANT */}
          {tab === 'ai' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-6 bg-white border border-[#DDD7CA] rounded-md p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif text-xl font-semibold">Trợ lý AI tổng hợp bản nháp 3 lớp</h2>
                  <span className="font-mono text-xs tabular-nums text-[#57534A]">
                    Hạn mức hôm nay: {dash.ai.usedToday}/{dash.ai.dailyLimit}
                  </span>
                </div>
                <p className="text-xs text-[#4A463E] leading-relaxed">
                  AI chỉ đọc các <strong>knowledge_units</strong> bạn chọn bên dưới (không nạp nguyên văn sách bản
                  quyền), tự động chạy bộ lọc YMYL và luôn lưu ở trạng thái <strong>review</strong> chờ chuyên gia duyệt.
                </p>

                <form onSubmit={handleRunAiDraft} className="space-y-4 text-xs">
                  <input
                    required
                    value={aiTopic}
                    onChange={(e) => setAiTopic(e.target.value)}
                    placeholder="Chủ đề bài viết cần tổng hợp (VD: Ăn ngũ cốc nguyên hạt phòng mỡ máu) *"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />

                  <select
                    value={aiCondition}
                    onChange={(e) => setAiCondition(e.target.value)}
                    className="w-full px-2.5 py-2 border border-[#CFC8B9] rounded bg-white"
                  >
                    {dash.conditions.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        Chuyên mục: {c.name}
                      </option>
                    ))}
                  </select>

                  <div className="space-y-2 max-h-56 overflow-y-auto border border-[#ECE8DF] rounded p-3 bg-[#F8F6F1]">
                    <div className="font-mono text-[#57534A]">CHỌN ĐƠN VỊ TRI THỨC ĐẦU VÀO:</div>
                    {dash.knowledgeUnits.map((ku) => {
                      const checked = selectedKuIds.includes(ku.id);
                      return (
                        <label key={ku.id} className="flex items-start gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedKuIds((prev) =>
                                checked ? prev.filter((x) => x !== ku.id) : [...prev, ku.id]
                              )
                            }
                            className="mt-0.5 accent-[#1B4D3E]"
                          />
                          <span>
                            <strong className="text-[#1B1A17]">[{ku.layer}]</strong> {ku.title}
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  <button
                    type="submit"
                    disabled={busy || selectedKuIds.length === 0}
                    className="px-5 py-2.5 bg-[#1B4D3E] hover:bg-[#143B2F] text-white rounded font-medium cursor-pointer disabled:opacity-50"
                  >
                    {busy ? 'Đang tổng hợp với Gemini…' : 'Tạo bản nháp chờ duyệt (Review)'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-6 space-y-3">
                <h2 className="font-serif text-xl font-semibold">Lịch sử tác vụ AI ({dash.ai.jobs.length})</h2>
                {dash.ai.jobs.length === 0 ? (
                  <div className="bg-white border border-[#DDD7CA] rounded-md p-6 text-xs text-[#57534A]">
                    Chưa có tác vụ AI nào được chạy trong phiên này.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {dash.ai.jobs.map((job) => (
                      <div key={job.id} className="bg-white border border-[#DDD7CA] rounded-md p-4 text-xs space-y-2">
                        <div className="flex justify-between">
                          <strong className="text-[#1B1A17]">{job.topic}</strong>
                          <span className="font-mono uppercase text-[#1B4D3E]">{job.status}</span>
                        </div>
                        {job.error_message && <div className="text-[#8C2D19]">{job.error_message}</div>}
                        <ul className="space-y-1 text-[#57534A]">
                          {job.steps.map((s) => (
                            <li key={s.id}>
                              • [{s.step_name}] {s.message}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: SEO / GEO */}
          {tab === 'seo' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 bg-white border border-[#DDD7CA] rounded-md overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#DDD7CA] bg-[#F2EFE7] font-mono text-[#57534A]">
                      <th className="py-3 px-4">Đường dẫn</th>
                      <th className="py-3 px-4">Tiêu đề SEO</th>
                      <th className="py-3 px-4">Chỉ mục</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE8DF]">
                    {dash.seo.map((s) => (
                      <tr
                        key={s.path}
                        onClick={() => {
                          setSeoPath(s.path);
                          setSeoTitle(s.title);
                          setSeoDesc(s.description);
                          setSeoNoindex(s.noindex);
                        }}
                        className="hover:bg-[#F8F6F1] cursor-pointer"
                      >
                        <td className="py-3 px-4 font-mono">{s.path}</td>
                        <td className="py-3 px-4">{s.title}</td>
                        <td className="py-3 px-4">{s.noindex ? 'noindex' : 'index'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="lg:col-span-5 bg-white border border-[#DDD7CA] rounded-md p-6 space-y-4">
                <h2 className="font-serif text-xl font-semibold">Cập nhật thẻ Meta / GEO</h2>
                <form onSubmit={handleSaveSeo} className="space-y-3 text-xs">
                  <input
                    required
                    value={seoPath}
                    onChange={(e) => setSeoPath(e.target.value)}
                    placeholder="Đường dẫn (VD: /thu-vien)"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded font-mono"
                  />
                  <input
                    required
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder="Tiêu đề meta"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <textarea
                    required
                    rows={3}
                    value={seoDesc}
                    onChange={(e) => setSeoDesc(e.target.value)}
                    placeholder="Mô tả meta"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={seoNoindex}
                      onChange={(e) => setSeoNoindex(e.target.checked)}
                      className="accent-[#1B4D3E]"
                    />
                    <span>Bật noindex (chặn lập chỉ mục)</span>
                  </label>
                  <button type="submit" disabled={busy} className="px-4 py-2 bg-[#1B4D3E] text-white rounded font-medium cursor-pointer">
                    Lưu cấu hình SEO
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB: MEDIA */}
          {tab === 'media' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 bg-white border border-[#DDD7CA] rounded-md p-6 space-y-4">
                <h2 className="font-serif text-xl font-semibold">Tải ảnh (kiểm tra magic byte R2)</h2>
                <p className="text-xs text-[#57534A]">
                  Máy chủ kiểm tra chữ ký nhị phân thực của tệp (PNG, JPEG, WebP, GIF ≤ 2MB) và chặn tệp SVG/HTML giả
                  mạo.
                </p>
                <form onSubmit={handleUploadMedia} className="space-y-3 text-xs">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={(e) => setMediaFile(e.target.files?.[0] ?? null)}
                    className="w-full text-xs"
                  />
                  <input
                    value={mediaAlt}
                    onChange={(e) => setMediaAlt(e.target.value)}
                    placeholder="Mô tả ảnh (alt text)"
                    className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                  />
                  <button
                    type="submit"
                    disabled={busy || !mediaFile}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#1B4D3E] text-white rounded font-medium cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Tải ảnh lên</span>
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 space-y-3">
                <h2 className="font-serif text-xl font-semibold">Kho ảnh đã kiểm duyệt ({dash.media.length})</h2>
                {dash.media.length === 0 ? (
                  <div className="bg-white border border-[#DDD7CA] rounded-md p-6 text-xs text-[#57534A]">
                    Chưa có tệp ảnh nào được tải lên.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {dash.media.map((m) => (
                      <div key={m.id} className="bg-white border border-[#DDD7CA] rounded-md p-3 space-y-2 text-xs">
                        <img
                          src={`/api/media/${m.id}`}
                          alt={m.alt_text}
                          referrerPolicy="no-referrer"
                          className="w-full h-36 object-cover rounded bg-[#F2EFE7]"
                        />
                        <div className="font-medium truncate">{m.filename}</div>
                        <div className="font-mono text-[#57534A] tabular-nums">
                          {m.mime_type} · {(m.size_bytes / 1024).toFixed(1)} KB
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: AUDIT LOGS */}
          {tab === 'audit' && (
            <div className="bg-white border border-[#DDD7CA] rounded-md overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#DDD7CA] bg-[#F2EFE7] font-mono text-[#57534A]">
                    <th className="py-3 px-4">Thời gian</th>
                    <th className="py-3 px-4">Tác nhân</th>
                    <th className="py-3 px-4">Hành động</th>
                    <th className="py-3 px-4">Đối tượng</th>
                    <th className="py-3 px-4">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DF]">
                  {dash.auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                        {log.created_at.replace('T', ' ').slice(0, 19)}
                      </td>
                      <td className="py-3 px-4">{log.actor}</td>
                      <td className="py-3 px-4 font-mono text-[#1B4D3E]">{log.action}</td>
                      <td className="py-3 px-4 font-mono">
                        {log.entity_type}:{log.entity_id}
                      </td>
                      <td className="py-3 px-4 text-[#57534A] max-w-md truncate">{JSON.stringify(log.detail)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {/* TAB: MONITORING & BACKUP / ROLLBACK */}
          {tab === 'backup' && (
            <div className="space-y-8">
              {monitoring && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="bg-white border border-[#DDD7CA] rounded-md p-4">
                    <div className="text-xs text-[#57534A]">Trạng thái dịch vụ</div>
                    <div className="font-mono text-lg font-semibold text-[#1B4D3E] mt-1">
                      Ổn định ({monitoring.uptime_seconds}s)
                    </div>
                  </div>
                  <div className="bg-white border border-[#DDD7CA] rounded-md p-4">
                    <div className="text-xs text-[#57534A]">Bài xuất bản / Chờ duyệt</div>
                    <div className="font-mono text-lg font-semibold text-[#1B1A17] tabular-nums mt-1">
                      {monitoring.counts.articles_published} / {monitoring.counts.articles_pending}
                    </div>
                  </div>
                  <div className="bg-white border border-[#DDD7CA] rounded-md p-4">
                    <div className="text-xs text-[#57534A]">Hạn mức AI hôm nay</div>
                    <div className="font-mono text-lg font-semibold text-[#1B1A17] tabular-nums mt-1">
                      {monitoring.ai.used_today}/{monitoring.ai.daily_limit}
                    </div>
                  </div>
                  <div className="bg-white border border-[#DDD7CA] rounded-md p-4">
                    <div className="text-xs text-[#57534A]">Mốc sao lưu hiện có</div>
                    <div className="font-mono text-lg font-semibold text-[#1B1A17] tabular-nums mt-1">
                      {monitoring.backups.snapshot_count}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-5 bg-white border border-[#DDD7CA] rounded-md p-6 space-y-4 self-start">
                  <h2 className="font-serif text-xl font-semibold">Tạo mốc sao lưu &amp; Xuất dữ liệu</h2>
                  <p className="text-xs text-[#4A463E] leading-relaxed">
                    Tạo điểm sao lưu (snapshot) trước mỗi đợt nhập liệu lớn để có thể khôi phục (rollback) ngay lập tức
                    nếu có sai sót, đồng thời xuất bản sao lưu JSON lưu ngoại tuyến.
                  </p>
                  <form onSubmit={handleCreateBackup} className="space-y-3 text-xs">
                    <input
                      value={backupLabel}
                      onChange={(e) => setBackupLabel(e.target.value)}
                      placeholder="Nhãn mốc sao lưu (VD: Trước đợt nhập Wave 2)"
                      className="w-full px-3 py-2 border border-[#CFC8B9] rounded"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={busy}
                        className="px-4 py-2 bg-[#1B4D3E] text-white rounded font-medium cursor-pointer disabled:opacity-50"
                      >
                        Tạo mốc sao lưu ngay
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleExportBackupJson}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-[#CFC8B9] hover:border-[#1B4D3E] text-[#1B1A17] rounded font-medium cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Tải tệp JSON</span>
                      </button>
                    </div>
                  </form>

                  <div className="pt-4 border-t border-[#ECE8DF] space-y-1.5 text-xs text-[#57534A]">
                    <div className="font-mono text-[#1B1A17]">CLOUDFLARE D1 PRODUCTION ROLLBACK</div>
                    <p>
                      Trên môi trường Cloudflare D1 thật, sử dụng kịch bản{' '}
                      <code className="font-mono text-[#1B1A17]">scripts/d1-backup-rollback.sh</code> (gọi{' '}
                      <code className="font-mono text-[#1B1A17]">wrangler d1 export</code> và{' '}
                      <code className="font-mono text-[#1B1A17]">wrangler d1 time-travel restore</code>).
                    </p>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-3">
                  <h2 className="font-serif text-xl font-semibold">Danh sách mốc sao lưu &amp; Khôi phục (Rollback)</h2>
                  {backups.length === 0 ? (
                    <div className="bg-white border border-[#DDD7CA] rounded-md p-6 text-xs text-[#57534A]">
                      Chưa có mốc sao lưu trong phiên này.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#DDD7CA] bg-white border border-[#DDD7CA] rounded-md">
                      {backups.map((snap) => (
                        <div key={snap.id} className="p-4 text-xs space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <strong className="text-sm text-[#1B1A17]">{snap.label}</strong>
                            <span className="font-mono text-[#57534A] tabular-nums">
                              {snap.created_at.replace('T', ' ').slice(0, 19)}
                            </span>
                          </div>
                          <div className="text-[#57534A] font-mono tabular-nums">
                            {snap.counts.foods} thực phẩm · {snap.counts.herbs} dược thảo · {snap.counts.recipes} công
                            thức · {snap.counts.conditions} bệnh lý · {snap.counts.articles} bài viết
                          </div>
                          <div className="pt-1">
                            {confirmRollbackId === snap.id ? (
                              <div className="flex flex-wrap items-center gap-2 p-2.5 bg-[#FDF7EC] border border-[#DFC48C] rounded">
                                <span className="text-[#6B3F0E]">
                                  Xác nhận đưa dữ liệu về mốc này và dựng lại chỉ mục?
                                </span>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleRestoreBackup(snap.id)}
                                  className="px-3 py-1 bg-[#8C2D19] text-white rounded font-medium cursor-pointer"
                                >
                                  Khôi phục ngay
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRollbackId(null)}
                                  className="px-3 py-1 border border-[#CFC8B9] bg-white rounded cursor-pointer"
                                >
                                  Huỷ
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmRollbackId(snap.id)}
                                className="inline-flex items-center gap-1.5 text-[#7C4D1E] hover:text-[#1B1A17] font-medium cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Khôi phục (Rollback) về mốc này</span>
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
