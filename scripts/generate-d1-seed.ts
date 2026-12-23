import fs from 'node:fs';
import path from 'node:path';
import {
  SEED_ARTICLES,
  SEED_CONDITIONS,
  SEED_FOODS,
  SEED_HERBS,
  SEED_KNOWLEDGE_UNITS,
  SEED_QUIZ_QUESTIONS,
  SEED_RECIPES,
  SEED_SOURCES,
} from '../core/data/seedData';
import { toAsciiFold } from '../core/domain/ymyl';

function sqlStr(val: string | undefined | null): string {
  const s = String(val ?? '');
  return `'${s.replace(/'/g, "''")}'`;
}

const lines: string[] = [
  '-- Local development Wave 1 sample seed ONLY (30 foods, 8 herbs, 15 recipes, 5 conditions, 5 articles).',
  '-- Generated deterministically via `npm run d1:seed-sql`.',
  '-- Strictly uses INSERT OR IGNORE so re-running never overwrites edited production data.',
  '-- Specialist medical & copyright confirmation is required before publishing to production.',
  '',
];

for (const s of SEED_SOURCES) {
  lines.push(
    `INSERT OR IGNORE INTO sources (id, type, title, author, year, era, licence_status, notes, url) VALUES (${sqlStr(s.id)}, ${sqlStr(s.type)}, ${sqlStr(s.title)}, ${sqlStr(s.author)}, ${sqlStr(s.year)}, ${sqlStr(s.era)}, ${sqlStr(s.licence_status)}, ${sqlStr(s.notes)}, ${sqlStr(s.url)});`
  );
}
lines.push('');

for (const ku of SEED_KNOWLEDGE_UNITS) {
  lines.push(
    `INSERT OR IGNORE INTO knowledge_units (id, title, summary, layer, source_id, location, master_slug, reviewed_by, reviewed_at) VALUES (${sqlStr(ku.id)}, ${sqlStr(ku.title)}, ${sqlStr(ku.summary)}, ${sqlStr(ku.layer)}, ${sqlStr(ku.source_id)}, ${sqlStr(ku.location)}, ${sqlStr(ku.master_slug)}, ${sqlStr(ku.reviewed_by)}, ${sqlStr(ku.reviewed_at)});`
  );
}
lines.push('');

for (const f of SEED_FOODS) {
  lines.push(
    `INSERT OR IGNORE INTO foods (id, slug, name, scientific_name, category, yin_yang_score, nature, flavors, five_element, organs, season, nutrition_json, cautions, modern_evidence_note, source_id, reviewed_by, reviewed_at) VALUES (${sqlStr(f.id)}, ${sqlStr(f.slug)}, ${sqlStr(f.name)}, ${sqlStr(f.scientific_name)}, ${sqlStr(f.category)}, ${f.yin_yang_score}, ${sqlStr(f.nature)}, ${sqlStr(f.flavors)}, ${sqlStr(f.five_element)}, ${sqlStr(f.organs)}, ${sqlStr(f.season)}, ${sqlStr(JSON.stringify(f.nutrition))}, ${sqlStr(f.cautions)}, ${sqlStr(f.modern_evidence_note)}, ${sqlStr(f.source_id)}, ${sqlStr(f.reviewed_by)}, ${sqlStr(f.reviewed_at)});`
  );
}
lines.push('');

for (const h of SEED_HERBS) {
  lines.push(
    `INSERT OR IGNORE INTO herbs (id, slug, name, scientific_name, category, yin_yang_score, nature, flavors, five_element, organs, season, nutrition_json, cautions, modern_evidence_note, risk_level, contraindications, drug_interactions, max_dose_note, source_id, reviewed_by, reviewed_at) VALUES (${sqlStr(h.id)}, ${sqlStr(h.slug)}, ${sqlStr(h.name)}, ${sqlStr(h.scientific_name)}, ${sqlStr(h.category)}, ${h.yin_yang_score}, ${sqlStr(h.nature)}, ${sqlStr(h.flavors)}, ${sqlStr(h.five_element)}, ${sqlStr(h.organs)}, ${sqlStr(h.season)}, ${sqlStr(JSON.stringify(h.nutrition))}, ${sqlStr(h.cautions)}, ${sqlStr(h.modern_evidence_note)}, ${sqlStr(h.risk_level)}, ${sqlStr(h.contraindications)}, ${sqlStr(h.drug_interactions)}, ${sqlStr(h.max_dose_note)}, ${sqlStr(h.source_id)}, ${sqlStr(h.reviewed_by)}, ${sqlStr(h.reviewed_at)});`
  );
}
lines.push('');

for (const r of SEED_RECIPES) {
  lines.push(
    `INSERT OR IGNORE INTO recipes (id, slug, name, servings, prep_time_minutes, ingredients_json, steps_json, yin_yang_note, five_element_balance, cooking_method, who_should_avoid, season, target_organs, health_goal, modern_evidence_note, source_id, reviewed_by, reviewed_at) VALUES (${sqlStr(r.id)}, ${sqlStr(r.slug)}, ${sqlStr(r.name)}, ${r.servings}, ${r.prep_time_minutes}, ${sqlStr(JSON.stringify(r.ingredients))}, ${sqlStr(JSON.stringify(r.steps))}, ${sqlStr(r.yin_yang_note)}, ${sqlStr(r.five_element_balance)}, ${sqlStr(r.cooking_method)}, ${sqlStr(r.who_should_avoid)}, ${sqlStr(r.season)}, ${sqlStr(r.target_organs)}, ${sqlStr(r.health_goal)}, ${sqlStr(r.modern_evidence_note)}, ${sqlStr(r.source_id)}, ${sqlStr(r.reviewed_by)}, ${sqlStr(r.reviewed_at)});`
  );
}
lines.push('');

for (const c of SEED_CONDITIONS) {
  lines.push(
    `INSERT OR IGNORE INTO conditions (id, slug, name, summary, evidence_summary, diet_principles, red_flags, classic_view, practice_view, source_id, reviewed_by, reviewed_at) VALUES (${sqlStr(c.id)}, ${sqlStr(c.slug)}, ${sqlStr(c.name)}, ${sqlStr(c.summary)}, ${sqlStr(c.evidence_summary)}, ${sqlStr(c.diet_principles)}, ${sqlStr(c.red_flags)}, ${sqlStr(c.classic_view)}, ${sqlStr(c.practice_view)}, ${sqlStr(c.source_id)}, ${sqlStr(c.reviewed_by)}, ${sqlStr(c.reviewed_at)});`
  );
}
lines.push('');

for (const a of SEED_ARTICLES) {
  lines.push(
    `INSERT OR IGNORE INTO articles (id, slug, title, excerpt, condition_slug, classic_section, practice_section, modern_section, red_flags, status, ymyl_check_passed, ymyl_violations_json, reviewed_by, reviewed_at) VALUES (${sqlStr(a.id)}, ${sqlStr(a.slug)}, ${sqlStr(a.title)}, ${sqlStr(a.excerpt)}, ${sqlStr(a.condition_slug)}, ${sqlStr(a.classic_section)}, ${sqlStr(a.practice_section)}, ${sqlStr(a.modern_section)}, ${sqlStr(a.red_flags)}, ${sqlStr(a.status)}, ${a.ymyl_check_passed ? 1 : 0}, ${sqlStr(JSON.stringify(a.ymyl_violations))}, ${sqlStr(a.reviewed_by)}, ${sqlStr(a.reviewed_at)});`
  );
  for (const sid of a.source_ids) {
    lines.push(
      `INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES (${sqlStr(a.id)}, ${sqlStr(sid)});`
    );
  }
}
lines.push('');

for (const q of SEED_QUIZ_QUESTIONS) {
  lines.push(
    `INSERT OR IGNORE INTO quiz_questions (id, order_index, prompt, options_json) VALUES (${sqlStr(q.id)}, ${q.order_index}, ${sqlStr(q.prompt)}, ${sqlStr(JSON.stringify(q.options))});`
  );
}
lines.push('');

// Populate FTS5 index safely (per-entity delete + insert so remote D1 keeps any curated/admin entries intact)
function pushFtsRow(entityType: string, entityId: string, slug: string, title: string, body: string): void {
  const bodyAscii = toAsciiFold(`${title} ${body}`);
  lines.push(
    `DELETE FROM search_index_fts WHERE entity_type = ${sqlStr(entityType)} AND entity_id = ${sqlStr(entityId)};`
  );
  lines.push(
    `INSERT INTO search_index_fts (entity_type, entity_id, slug, title, body, body_ascii) VALUES (${sqlStr(entityType)}, ${sqlStr(entityId)}, ${sqlStr(slug)}, ${sqlStr(title)}, ${sqlStr(body)}, ${sqlStr(bodyAscii)});`
  );
}

for (const f of SEED_FOODS) {
  const body = `${f.category} ${f.nature} ${f.five_element} ${f.organs} ${f.modern_evidence_note}`;
  pushFtsRow('food', f.id, f.slug, f.name, body);
}
for (const h of SEED_HERBS) {
  const body = `${h.contraindications} ${h.drug_interactions} ${h.modern_evidence_note}`;
  pushFtsRow('herb', h.id, h.slug, h.name, body);
}
for (const r of SEED_RECIPES) {
  const body = `${r.season} ${r.health_goal} ${r.yin_yang_note} ${r.modern_evidence_note}`;
  pushFtsRow('recipe', r.id, r.slug, r.name, body);
}
for (const a of SEED_ARTICLES) {
  if (a.status !== 'published') continue;
  const body = `${a.excerpt} ${a.classic_section} ${a.practice_section} ${a.modern_section}`;
  pushFtsRow('article', a.id, a.slug, a.title, body);
}
for (const c of SEED_CONDITIONS) {
  const title = c.name;
  const body = [c.summary, c.evidence_summary, c.diet_principles, c.classic_view, c.practice_view]
    .filter(Boolean)
    .join(' ');
  pushFtsRow('condition', c.id, c.slug, title, body);
}

const outPath = path.resolve(process.cwd(), 'seed/sample-content.sql');
fs.writeFileSync(outPath, `${lines.join('\n')}\n`, 'utf-8');
console.log(
  `Wrote ${outPath} (${SEED_FOODS.length} foods, ${SEED_HERBS.length} herbs, ${SEED_RECIPES.length} recipes, ${SEED_CONDITIONS.length} conditions, ${SEED_ARTICLES.length} articles)`
);
