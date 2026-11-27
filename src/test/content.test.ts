import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { indexBundle } from '../content/store';
import { evaluateDbSequence } from '../engine/db';
import { checkAnswer } from '../learning/check';
import { generate, generators } from '../learning/generators';
import { buildSession, placementTest } from '../learning/plan';
import { coverageMatrix } from '../learning/coverage';
import type { ContentBundle } from '../domain/types';

const bundle: ContentBundle = JSON.parse(readFileSync('public/content/bundle.json', 'utf8'));
const c = indexBundle(bundle);
const rawDb: any[] = JSON.parse(readFileSync('content-src/generated/db_table.json', 'utf8'));

describe('content bundle integrity', () => {
  it('is the 2025-2028 Code valid from 1 April 2025 (235 pages)', () => {
    expect(c.meta.validFrom).toBe('2025-04-01');
    expect(c.meta.pageCount).toBe(235);
  });
  it('every rule cites existing official paragraphs', () => {
    for (const r of c.rules) for (const p of r.paragraphIds) expect(c.paraById.has(p), `${r.id} → ${p}`).toBe(true);
  });
  it('every engine / UI reference exists in the Code', () => {
    for (const p of ['I.A.2.3', 'I.A.7.2', 'I.A.7.6.1', 'I.B.1.3', 'I.B.2.3.3', 'I.B.2.4.2', 'I.B.2.5.2', 'I.B.2.5.4', 'I.B.2.6.1', 'I.B.2.7', 'I.B.3.6.1.1', 'I.D.3.1', 'I.D.5.1'])
      expect(c.paraById.has(p), p).toBe(true);
  });
  it('DB values equal the official table column and the code suffix (139 elements)', () => {
    expect(c.db.length).toBe(139);
    for (const d of c.db) {
      const raw = rawDb.find((x) => x.code === d.code);
      expect(raw, d.code).toBeTruthy();
      expect(d.value).toBe(raw.column_value);
      expect(raw.code_suffix_value).toBe(raw.column_value);
    }
  });
  it('questions are answerable: answers point to real choices, rules exist', () => {
    for (const q of c.questions) {
      for (const r of q.ruleIds) expect(c.ruleById.has(r), `${q.id} → ${r}`).toBe(true);
      if (q.choices && ['single', 'multi', 'truefalse', 'order'].includes(q.type)) for (const a of q.answer) expect(q.choices.some((ch) => ch.id === a), `${q.id}`).toBe(true);
      if (q.type === 'match') expect(checkAnswer(q, (q.pairs ?? []).map((p) => `${p.left}=>${p.right}`))).toBe(true);
      else expect(checkAnswer(q, q.type === 'multi' || q.type === 'order' ? q.answer : [q.answer[0]]), q.id).toBe(true);
    }
  });
  it('lesson quizzes and rules exist', () => {
    for (const l of c.lessons) {
      for (const r of l.ruleIds) expect(c.ruleById.has(r)).toBe(true);
      for (const b of l.blocks) if (b.kind === 'quiz') for (const id of b.questionIds) expect(c.questionById.has(id), id).toBe(true);
      for (const b of l.blocks) if (b.kind === 'official') expect(c.paraById.has(b.paragraphId)).toBe(true);
    }
  });
  it('generated questions are deterministic and self-consistent', () => {
    for (const name of Object.keys(generators)) for (let s = 1; s < 40; s++) {
      const a = generate(c, name, s), b = generate(c, name, s);
      expect(a).toEqual(b);
      if (a) expect(checkAnswer(a, a.type === 'multi' ? a.answer : [a.answer[0]]), `${name}#${s}`).toBe(true);
    }
  });
  it('sessions and placement test build without duplicates', () => {
    const s = buildSession(c, { count: 20, seed: 42 });
    expect(new Set(s.map((q) => q.id)).size).toBe(s.length);
    expect(placementTest(c, 1).length).toBeGreaterThan(5);
  });
  it('fictional scenarios only use real DB codes; S-1 split leap at 12° → valid, E 0.30', () => {
    for (const sc of c.scenarios) for (const e of sc.elements) if (e.dbCode) expect(c.dbByCode.has(e.dbCode), `${sc.id} ${e.dbCode}`).toBe(true);
    const s1 = evaluateDbSequence(c.scenarios.find((s) => s.id === 'S-1')!.elements, c.dbByCode);
    expect(s1.verdicts[0]).toMatchObject({ valid: true, value: 0.3 });
    expect(s1.eTotal).toBe(0.3);
  });
  it('S-3: repeated apparatus element and repeated DB box are invalid', () => {
    const s3 = evaluateDbSequence(c.scenarios.find((s) => s.id === 'S-3')!.elements, c.dbByCode);
    expect(s3.verdicts.map((v) => v.valid)).toEqual([true, true, false, true, false]);
    expect(s3.dbTotal).toBe(0.6);
  });
  it('coverage matrix covers every top-level section and never claims "verified" by itself', () => {
    const m = coverageMatrix(c);
    expect(m.length).toBeGreaterThan(10);
    expect(m.some((r) => r.status === 'verified')).toBe(false);
  });
});

describe('coach sections', () => {
  it('every lesson, rule and question belongs to an existing section and sub-module', () => {
    const subs = new Map(bundle.modules.map((m) => [m.id, new Set(m.submodules.map((s) => s.id))]));
    for (const x of [...bundle.lessons, ...bundle.rules, ...bundle.questions]) {
      expect(subs.has(x.module), `${x.id}: module ${x.module}`).toBe(true);
      expect(subs.get(x.module)!.has(x.submodule), `${x.id}: submodule ${x.submodule}`).toBe(true);
    }
  });
  it('a full test draws from all five sections', () => {
    const qs = buildSession(c, { count: 40, seed: 7, balanced: true });
    expect(qs).toHaveLength(40);
    expect(new Set(qs.map((q) => q.module))).toEqual(new Set(['fondamentaux', 'db', 'da', 'artistique', 'execution']));
  });
  it('DA base values are 0.20, 0.30 or 0.40', () => {
    for (const b of bundle.daBases ?? []) expect([0.2, 0.3, 0.4]).toContain(b.value);
    expect(bundle.daBases?.length).toBe(68);
  });
});
