/**
 * Builds the runtime content bundle (public/content/*.json) from:
 *   - content-src/generated/*.json : extracted from the official PDF by scripts/extract/*.py
 *   - content-src/*.ts             : curated rules, lessons, questions (French)
 * Run: npm run content
 * The app fetches these JSON files at runtime, so the Code can be updated without rebuilding the app.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { modules } from '../content-src/modules';
import { daBases } from '../content-src/da-bases';
import { rules } from '../content-src/rules';
import { lessons } from '../content-src/lessons';
import { questions } from '../content-src/questions';
import { glossary, scenarios } from '../content-src/extras';
import { balanceRowsFr, jumpRowsFr, jumpVariants, rotationRowsFr } from '../content-src/db-variants';
import type { CodeMeta, DbElement, Flashcard, OfficialParagraph } from '../src/domain/types';
import { existsSync, writeFileSync as wf } from 'node:fs';
import { normKey } from '../src/pdf/codeText';

// The full extraction (paragraphs.json, with the official text) stays local and is never committed (FIG copyright).
// What is shipped is an index without text: id, page, title, and a short anchor to find the paragraph in the user's PDF.
const INDEX = 'content-src/generated/paragraph-index.json';
if (existsSync('content-src/generated/paragraphs.json')) {
  const full: any[] = JSON.parse(readFileSync('content-src/generated/paragraphs.json', 'utf8'));
  const idx = full.map(({ text, ...p }) => ({ ...p, anchor: normKey(`${p.num} ${text}`).slice(0, 28) }));
  wf(INDEX, JSON.stringify(idx, null, 0));
}
const paragraphs: OfficialParagraph[] = JSON.parse(readFileSync(INDEX, 'utf8'));
const rawDb: any[] = JSON.parse(readFileSync('content-src/generated/db_table.json', 'utf8'));

const db: DbElement[] = rawDb.map((r) => {
  const v = r.group === 'jump' ? jumpVariants[r.code] : undefined;
  const flags: string[] = [];
  if (r.flag) flags.push(r.flag);
  if (r.code === '1.3608') flags.push('Valeur 0.80 lue dans un en-tête intégré à la case (p. 81).');
  return {
    code: r.code, group: r.group, part: 'I', page: r.page, row: r.row,
    rowTextEn: r.row_text, rowFr: (r.group === 'jump' ? jumpRowsFr : r.group === 'balance' ? balanceRowsFr : rotationRowsFr)[r.row], value: r.column_value, cellBbox: r.cell_bbox,
    variantFr: v?.fr, variantConfidence: v?.c,
    status: v ? 'needs_review' : 'extracted',
    flags,
  } satisfies DbElement;
});
const rowFr = (e: DbElement) => (e.group === 'jump' ? jumpRowsFr[e.row] : e.group === 'balance' ? balanceRowsFr[e.row] : rotationRowsFr[e.row]);
const GROUP = { jump: { sub: 'sauts', table: 'Tableau des sauts' }, balance: { sub: 'equilibres', table: 'Tableau des équilibres' }, rotation: { sub: 'rotations', table: 'Tableau des rotations' } } as const;

// ── automatic flashcards from curated rules + DB tables
const flashcards: Flashcard[] = [];
for (const r of rules) {
  flashcards.push({ id: `fc-${r.id}`, module: r.module, submodule: r.submodule, level: (Math.min(5, r.complexity) as any), kind: r.penalty ? 'penalty' : 'rule',
    front: r.title.includes('?') ? r.title : `Que dit le Code : « ${r.title} » ?`, back: r.summary, explanation: r.explanation, exceptions: r.exceptions, ruleIds: [r.id] });
}
for (const e of db) {
  const G = GROUP[e.group];
  const name = e.variantFr ? `${e.variantFr}` : rowFr(e) ?? e.rowTextEn;
  flashcards.push({ id: `fc-db-${e.code}`, module: 'db', submodule: G.sub, level: 2, kind: 'value',
    front: `Valeur de la DB ${e.code} ?\n${rowFr(e) ?? e.rowTextEn}${e.variantFr ? `\nCase : ${e.variantFr}` : ''}`,
    back: `${e.value.toFixed(2)} p.`, explanation: `${G.table}, ligne ${e.row}, p. ${e.page}.${e.variantConfidence && e.variantConfidence !== 'high' ? ' Description de la case lue sur la figure : à vérifier.' : ''}`,
    ruleIds: ['DB-VAL-01'], figure: { code: e.code, page: e.page, bbox: e.cellBbox } });
  flashcards.push({ id: `fc-fig-${e.code}`, module: 'db', submodule: G.sub, level: 2, kind: 'figure',
    front: `Figure officielle : quelle difficulté ?`, back: `${e.code} : ${name} (${e.value.toFixed(2)} p.)`,
    ruleIds: ['DB-DEF-01'], figure: { code: e.code, page: e.page, bbox: e.cellBbox } });
}
for (const g of glossary) {
  flashcards.push({ id: `fc-gl-${g.en.replace(/\W+/g, '-')}`, module: g.ref?.startsWith('I.A') ? 'fondamentaux' : 'db', submodule: 'glossaire', level: 1, kind: 'definition',
    front: `${g.term} (${g.en})`, back: g.fr, ruleIds: [] });
}

const meta: CodeMeta = {
  id: 'fig-rg-cop-2025-2028-2025-04', title: 'FIG Rhythmic Gymnastics Code of Points 2025-2028',
  edition: 'Valid from 1st April 2025', validFrom: '2025-04-01', errataDate: '2025-02-06', publication: '2024-04-22',
  pageCount: 235, part1Pages: [8, 134], part2Pages: [135, 234],
  pdfFileName: 'en_1.1 - RG Code of Points 2025-2028 - valid from 1st April 2025.pdf',
  contentVersion: '', generatedAt: new Date().toISOString(),
};

// ── integrity checks (also covered by unit tests)
const pids = new Set(paragraphs.map((p) => p.id));
const errors: string[] = [];
for (const r of rules) for (const p of r.paragraphIds) if (!pids.has(p)) errors.push(`rule ${r.id}: unknown paragraph ${p}`);
const rids = new Set(rules.map((r) => r.id));
for (const q of questions) for (const r of q.ruleIds) if (!rids.has(r)) errors.push(`question ${q.id}: unknown rule ${r}`);
for (const l of lessons) {
  for (const r of l.ruleIds) if (!rids.has(r)) errors.push(`lesson ${l.id}: unknown rule ${r}`);
  for (const b of l.blocks) {
    if (b.kind === 'quiz') for (const q of b.questionIds) if (!questions.find((x) => x.id === q)) errors.push(`lesson ${l.id}: unknown question ${q}`);
    if (b.kind === 'official' && !pids.has(b.paragraphId)) errors.push(`lesson ${l.id}: unknown paragraph ${b.paragraphId}`);
  }
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

// page of each rule = first official paragraph
const pageOf = new Map(paragraphs.map((p) => [p.id, p.page]));
const out = {
  meta, modules,
  rules: rules.map((r) => ({ ...r, pages: [...new Set(r.paragraphIds.map((p) => pageOf.get(p)))] })),
  paragraphs, db, lessons, questions, flashcards, glossary, scenarios, daBases,
};
const json = JSON.stringify(out);
meta.contentVersion = createHash('sha256').update(json).digest('hex').slice(0, 12);
mkdirSync('public/content', { recursive: true });
writeFileSync('public/content/bundle.json', JSON.stringify(out));
writeFileSync('public/content/manifest.json', JSON.stringify({ contentVersion: meta.contentVersion, codeId: meta.id, generatedAt: meta.generatedAt }));
console.log(`content ${meta.contentVersion}: ${paragraphs.length} paragraphs, ${rules.length} rules, ${db.length} DB, ${lessons.length} lessons, ${questions.length} questions, ${flashcards.length} flashcards`);
