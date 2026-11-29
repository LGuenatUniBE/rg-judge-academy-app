import type { ContentBundle, Level, Question } from '../domain/types';
import { generate, generators, rng } from './generators';
import type { Attempt, CardState } from '../storage/db';
import { weaknesses } from './mastery';

export interface PlanFilter { module?: string; submodule?: string; level?: Level | 0; skill?: string; count: number; seed?: number; onlyIds?: string[]; balanced?: boolean }

const shuffle = <T,>(r: () => number, a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** Number of questions for a session of N minutes (≈ 40 s per question, at least 5). */
export const questionsForMinutes = (min: number) => Math.max(5, Math.round((min * 60) / 40));

export function poolFor(c: ContentBundle, f: Omit<PlanFilter, 'count'>, seed: number, genPerKind = 6): Question[] {
  const r = rng(seed);
  const statics = c.questions.filter((q) => (!f.module || q.module === f.module) && (!f.submodule || q.submodule === f.submodule) && (!f.level || q.level === f.level) && (!f.skill || q.skill === f.skill));
  const gens: Question[] = [];
  for (const [name, g] of Object.entries(generators)) {
    if (f.module && g.module !== f.module) continue;
    for (let i = 0; i < genPerKind; i++) {
      const q = generate(c, name, Math.floor(r() * 1e9));
      if (!q) continue;
      if (f.submodule && q.submodule !== f.submodule) continue;
      if (f.level && q.level !== f.level) continue;
      if (f.skill && q.skill !== f.skill) continue;
      gens.push(q);
    }
  }
  const seen = new Set<string>();
  return [...statics, ...gens].filter((q) => (seen.has(q.id) ? false : (seen.add(q.id), true)));
}

export function buildSession(c: ContentBundle, f: PlanFilter): Question[] {
  const seed = f.seed ?? Date.now();
  if (f.onlyIds) {
    const all = poolFor(c, {}, seed, 0);
    return f.onlyIds.map((id) => all.find((q) => q.id === id) ?? regenerate(c, id)).filter(Boolean) as Question[];
  }
  const r = rng(seed);
  const pool = shuffle(r, poolFor(c, f, seed));
  if (!f.balanced) return pool.slice(0, f.count);
  // Full test: take questions in turn from each section so that D (DB, DA), A and E are all represented.
  const groups = new Map<string, Question[]>();
  // The full test is the individual test: group exercises (part G) have their own module test.
  const individual = new Set(c.modules.filter((m) => m.part !== 'G').map((m) => m.id));
  for (const q of pool) if (f.module || individual.has(q.module)) groups.set(q.module, [...(groups.get(q.module) ?? []), q]);
  const out: Question[] = [];
  while (out.length < f.count && [...groups.values()].some((g) => g.length)) for (const g of groups.values()) { const q = g.shift(); if (q && out.length < f.count) out.push(q); }
  return shuffle(r, out);
}

/** Generated questions encode their recipe in the id only partially; keep a cache for exam retries. */
const genCache = new Map<string, Question>();
export function remember(qs: Question[]) { for (const q of qs) if (q.generated) genCache.set(q.id, q); }
export function regenerate(_c: ContentBundle, id: string) { return genCache.get(id) ?? null; }

/** Placement test: for each available module, 2 questions at each level 1..4 when they exist. */
export function placementTest(c: ContentBundle, seed = Date.now()): Question[] {
  const r = rng(seed);
  const out: Question[] = [];
  const mods = [...new Set(c.questions.map((q) => q.module))];
  for (const m of mods) for (const lvl of [1, 2, 3, 4] as Level[]) out.push(...shuffle(r, poolFor(c, { module: m, level: lvl }, seed + lvl)).slice(0, 2));
  return out;
}

export function placementResult(qs: Question[], correct: boolean[]) {
  const res: Record<string, number> = {};
  const by = new Map<string, Map<number, { n: number; ok: number }>>();
  qs.forEach((q, i) => {
    const m = by.get(q.module) ?? new Map(); const l = m.get(q.level) ?? { n: 0, ok: 0 };
    l.n++; if (correct[i]) l.ok++; m.set(q.level, l); by.set(q.module, m);
  });
  for (const [mod, lv] of by) {
    let level = 1;
    for (const k of [1, 2, 3, 4]) { const s = lv.get(k); if (s && s.ok / s.n >= 0.5) level = Math.min(5, k + 1); else if (s) break; }
    res[mod] = level;
  }
  return res; // suggested starting level per module
}

export interface DailyPlan { due: string[]; errors: string[]; weak: Question[]; fresh: Question[]; visual: Question[]; scenarioId?: string; lessonId?: string }

/** "Mon entraînement du jour": due cards + error review + weak points + new notions + visuals + a short simulation. */
export function dailyPlan(c: ContentBundle, cards: CardState[], attempts: Attempt[], seenLessons: Set<string>, minutes: number, seed = Date.now()): DailyPlan {
  const r = rng(seed);
  const budget = questionsForMinutes(minutes);
  const now = Date.now();
  const due = cards.filter((s) => !s.suspended && new Date(s.card.due).getTime() <= now).sort((a, b) => +new Date(a.card.due) - +new Date(b.card.due)).map((s) => s.id);
  const errors = cards.filter((s) => s.inErrorDeck).map((s) => s.id);
  const weakRules = weaknesses(attempts, now).slice(0, 5).map(([id]) => id);
  const pool = poolFor(c, {}, seed);
  const weak = shuffle(r, pool.filter((q) => q.ruleIds.some((x) => weakRules.includes(x)))).slice(0, Math.ceil(budget * 0.3));
  const answered = new Set(attempts.map((a) => a.itemId));
  const fresh = shuffle(r, pool.filter((q) => !answered.has(q.id) && !q.generated)).slice(0, Math.ceil(budget * 0.25));
  const visual = shuffle(r, pool.filter((q) => q.skill === 'visual' && !q.figure)).slice(0, Math.max(1, Math.ceil(budget * 0.15)));
  const lesson = c.lessons.find((l) => !seenLessons.has(l.id));
  const scen = c.scenarios.filter((s) => s.level !== 'advanced');
  return {
    due: due.slice(0, Math.ceil(budget * 0.5)), errors: errors.slice(0, Math.ceil(budget * 0.3)),
    weak, fresh, visual, scenarioId: minutes >= 10 ? scen[Math.floor(r() * scen.length)]?.id : undefined, lessonId: lesson?.id,
  };
}
