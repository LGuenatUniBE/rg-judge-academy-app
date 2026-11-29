import type { Attempt } from '../storage/db';

/**
 * Mastery is based on repeated performance AND retention over time, never on a single answer.
 *  0 Non vu · 1 Consulté (lesson read, no evidence) · 2 En apprentissage · 3 Acquis · 4 Maîtrisé
 *  Acquis   : ≥ 2 correct answers on ≥ 2 different days, and ≥ 2 of the last 3 correct
 *  Maîtrisé : ≥ 3 correct answers on ≥ 3 different days spanning ≥ 7 days, last answer correct,
 *             and ≥ 80 % of the last 5 correct
 */
export const MASTERY_LABELS = ['Non vu', 'Consulté', 'En apprentissage', 'Acquis', 'Maîtrisé'] as const;
const DAY = 86400000;
const dayKey = (ts: number) => Math.floor(ts / DAY);

export function masteryFromAttempts(atts: Attempt[], consulted: boolean): 0 | 1 | 2 | 3 | 4 {
  if (!atts.length) return consulted ? 1 : 0;
  const sorted = [...atts].sort((a, b) => a.ts - b.ts);
  const correct = sorted.filter((a) => a.correct);
  const days = new Set(correct.map((a) => dayKey(a.ts)));
  const last5 = sorted.slice(-5), last3 = sorted.slice(-3);
  const span = correct.length ? (correct[correct.length - 1].ts - correct[0].ts) / DAY : 0;
  if (correct.length >= 3 && days.size >= 3 && span >= 7 && sorted[sorted.length - 1].correct && last5.filter((a) => a.correct).length / last5.length >= 0.8) return 4;
  if (correct.length >= 2 && days.size >= 2 && last3.filter((a) => a.correct).length >= 2) return 3;
  return 2;
}

export function ruleMastery(attempts: Attempt[], seenRules: Set<string>) {
  const by = new Map<string, Attempt[]>();
  for (const a of attempts) for (const r of a.ruleIds) by.set(r, [...(by.get(r) ?? []), a]);
  return (ruleId: string) => masteryFromAttempts(by.get(ruleId) ?? [], seenRules.has(ruleId));
}

/** Weakness score per rule: recent errors weigh more (half-life 10 days). */
export function weaknesses(attempts: Attempt[], now = Date.now()) {
  const score = new Map<string, number>();
  for (const a of attempts) {
    const w = Math.pow(0.5, (now - a.ts) / (10 * DAY));
    for (const r of a.ruleIds) score.set(r, (score.get(r) ?? 0) + (a.correct ? -0.6 : 1) * w);
  }
  return [...score.entries()].filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]);
}

/** Confusions: wrong choices that correspond to another rule's answer are tracked by given text. */
export function frequentErrors(attempts: Attempt[], limit = 8) {
  const m = new Map<string, { itemId: string; count: number; last: number; module: string }>();
  for (const a of attempts.filter((x) => !x.correct)) {
    const e = m.get(a.itemId) ?? { itemId: a.itemId, count: 0, last: 0, module: a.module };
    e.count++; e.last = Math.max(e.last, a.ts); m.set(a.itemId, e);
  }
  return [...m.values()].sort((a, b) => b.count - a.count || b.last - a.last).slice(0, limit);
}

export function streak(days: Set<number>, today = dayKey(Date.now())) {
  let n = 0;
  let d = days.has(today) ? today : today - 1;
  while (days.has(d)) { n++; d--; }
  return n;
}
export { dayKey, DAY };

/**
 * Progress of a module, between 0 and 1. It moves at every step (lesson finished, answer given),
 * not only once a rule is "Acquis" (which needs several days): each finished lesson counts as 1,
 * each rule counts its mastery level / 4 (Consulté 25 %, En apprentissage 50 %, Acquis 75 %, Maîtrisé 100 %).
 */
export function moduleProgress(ruleIds: string[], lessonIds: string[], mastery: (id: string) => number, completedLessons: Set<string>) {
  const total = ruleIds.length + lessonIds.length;
  if (!total) return 0;
  const done = lessonIds.filter((l) => completedLessons.has(l)).length + ruleIds.reduce((s, r) => s + mastery(r) / 4, 0);
  return done / total;
}
