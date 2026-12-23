-- Migration 0001: Initial schema for bepthucduong.org
-- Rule: Never use INSERT OR REPLACE for real content data. Schema changes require new migrations.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sources (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('classic', 'modern_book', 'journal', 'web')),
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  year TEXT NOT NULL,
  era TEXT NOT NULL DEFAULT '',
  licence_status TEXT NOT NULL CHECK (licence_status IN ('public_domain', 'licensed', 'copyrighted', 'unknown')),
  notes TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS knowledge_units (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  layer TEXT NOT NULL CHECK (layer IN ('classic', 'practice', 'modern')),
  source_id TEXT NOT NULL REFERENCES sources(id) ON DELETE RESTRICT,
  location TEXT NOT NULL DEFAULT '',
  master_slug TEXT NOT NULL DEFAULT '',
  reviewed_by TEXT NOT NULL DEFAULT '',
  reviewed_at TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS foods (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  scientific_name TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  yin_yang_score INTEGER NOT NULL CHECK (yin_yang_score BETWEEN -5 AND 5),
  nature TEXT NOT NULL CHECK (nature IN ('hàn', 'lương', 'bình', 'ôn', 'nhiệt')),
  flavors TEXT NOT NULL DEFAULT '',
  five_element TEXT NOT NULL CHECK (five_element IN ('mộc', 'hỏa', 'thổ', 'kim', 'thủy')),
  organs TEXT NOT NULL DEFAULT '',
  season TEXT NOT NULL DEFAULT '',
  nutrition_json TEXT NOT NULL DEFAULT '{}',
  cautions TEXT NOT NULL DEFAULT '',
  modern_evidence_note TEXT NOT NULL DEFAULT '',
  source_id TEXT REFERENCES sources(id) ON DELETE SET NULL,
  reviewed_by TEXT NOT NULL DEFAULT '',
  reviewed_at TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS herbs (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  scientific_name TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'dược thảo',
  yin_yang_score INTEGER NOT NULL CHECK (yin_yang_score BETWEEN -5 AND 5),
  nature TEXT NOT NULL CHECK (nature IN ('hàn', 'lương', 'bình', 'ôn', 'nhiệt')),
  flavors TEXT NOT NULL DEFAULT '',
  five_element TEXT NOT NULL CHECK (five_element IN ('mộc', 'hỏa', 'thổ', 'kim', 'thủy')),
  organs TEXT NOT NULL DEFAULT '',
  season TEXT NOT NULL DEFAULT '',
  nutrition_json TEXT NOT NULL DEFAULT '{}',
  cautions TEXT NOT NULL DEFAULT '',
  modern_evidence_note TEXT NOT NULL DEFAULT '',
  risk_level TEXT NOT NULL CHECK (risk_level IN ('low', 'moderate', 'high')),
  contraindications TEXT NOT NULL,
  drug_interactions TEXT NOT NULL DEFAULT '',
  max_dose_note TEXT NOT NULL DEFAULT '',
  source_id TEXT REFERENCES sources(id) ON DELETE SET NULL,
  reviewed_by TEXT NOT NULL DEFAULT '',
  reviewed_at TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS recipes (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  servings INTEGER NOT NULL DEFAULT 2,
  prep_time_minutes INTEGER NOT NULL DEFAULT 30,
  ingredients_json TEXT NOT NULL DEFAULT '[]',
  steps_json TEXT NOT NULL DEFAULT '[]',
  yin_yang_note TEXT NOT NULL DEFAULT '',
  five_element_balance TEXT NOT NULL DEFAULT '',
  cooking_method TEXT NOT NULL DEFAULT '',
  who_should_avoid TEXT NOT NULL,
  season TEXT NOT NULL DEFAULT '',
  target_organs TEXT NOT NULL DEFAULT '',
  health_goal TEXT NOT NULL DEFAULT '',
  modern_evidence_note TEXT NOT NULL DEFAULT '',
  source_id TEXT NOT NULL REFERENCES sources(id) ON DELETE RESTRICT,
  reviewed_by TEXT NOT NULL DEFAULT '',
  reviewed_at TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS conditions (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  evidence_summary TEXT NOT NULL DEFAULT '',
  diet_principles TEXT NOT NULL DEFAULT '',
  red_flags TEXT NOT NULL,
  classic_view TEXT NOT NULL DEFAULT '',
  practice_view TEXT NOT NULL DEFAULT '',
  source_id TEXT REFERENCES sources(id) ON DELETE SET NULL,
  reviewed_by TEXT NOT NULL DEFAULT '',
  reviewed_at TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  condition_slug TEXT NOT NULL DEFAULT '',
  classic_section TEXT NOT NULL DEFAULT '',
  practice_section TEXT NOT NULL DEFAULT '',
  modern_section TEXT NOT NULL DEFAULT '',
  red_flags TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'published')),
  ymyl_check_passed INTEGER NOT NULL DEFAULT 0 CHECK (ymyl_check_passed IN (0, 1)),
  ymyl_violations_json TEXT NOT NULL DEFAULT '[]',
  reviewed_by TEXT NOT NULL DEFAULT '',
  reviewed_at TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS article_sources (
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  source_id TEXT NOT NULL REFERENCES sources(id) ON DELETE RESTRICT,
  citation_note TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (article_id, source_id)
);

CREATE TABLE IF NOT EXISTS seo_geo_metadata (
  path TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  canonical_url TEXT NOT NULL DEFAULT '',
  noindex INTEGER NOT NULL DEFAULT 0 CHECK (noindex IN (0, 1)),
  schema_type TEXT NOT NULL DEFAULT 'WebPage',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE VIRTUAL TABLE IF NOT EXISTS search_index_fts USING fts5(
  entity_type UNINDEXED,
  entity_id UNINDEXED,
  slug UNINDEXED,
  title,
  body,
  body_ascii
);

CREATE TABLE IF NOT EXISTS cms_audit_logs (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  detail_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ai_jobs (
  id TEXT PRIMARY KEY,
  topic TEXT NOT NULL,
  knowledge_unit_ids_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL CHECK (status IN ('queued', 'running', 'completed', 'failed')),
  article_id TEXT REFERENCES articles(id) ON DELETE SET NULL,
  error_message TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ai_job_step_logs (
  id TEXT PRIMARY KEY,
  job_id TEXT NOT NULL REFERENCES ai_jobs(id) ON DELETE CASCADE,
  step_name TEXT NOT NULL,
  status TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS media_assets (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  r2_key TEXT NOT NULL UNIQUE,
  alt_text TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS quiz_questions (
  id TEXT PRIMARY KEY,
  order_index INTEGER NOT NULL,
  prompt TEXT NOT NULL,
  options_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quiz_results (
  id TEXT PRIMARY KEY,
  tendency TEXT NOT NULL,
  score_yin_yang INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
