import type { ContentBundle, VerifStatus } from '../domain/types';
import { t as tr } from '../i18n/i18n';

/**
 * Coverage matrix, computed from the content itself (never hard-coded), so it cannot claim more than exists.
 * A paragraph "has content" when a curated rule cites it, or it is a descendant of a cited heading.
 */
export interface SectionCoverage {
  id: string; title: string; page: number; part: 'I' | 'G';
  paragraphs: number; paragraphsWithContent: number;
  rules: number; lessons: number; questions: number; flashcards: number; figures: number; dbElements: number;
  status: VerifStatus; remaining: string;
}

const under = (pid: string, prefix: string) => pid === prefix || pid.startsWith(prefix + '.') || (prefix.endsWith('.') && pid.startsWith(prefix));

export function coverageFor(c: ContentBundle, prefixes: string[]) {
  const paras = c.paragraphs.filter((p) => prefixes.some((x) => under(p.id, x)));
  const cited = new Set(c.rules.flatMap((r) => r.paragraphIds));
  const withContent = paras.filter((p) => cited.has(p.id) || [...cited].some((cid) => p.id.startsWith(cid + '.'))).length;
  return { paragraphs: paras.length, paragraphsWithContent: withContent };
}

export function coverageMatrix(c: ContentBundle): SectionCoverage[] {
  const tops = c.paragraphs.filter((p) => p.depth === 1);
  const cited = new Set(c.rules.flatMap((r) => r.paragraphIds));
  return tops.map((t) => {
    const prefix = t.id;
    const { paragraphs, paragraphsWithContent } = coverageFor(c, [prefix]);
    const rules = c.rules.filter((r) => r.paragraphIds.some((p) => under(p, prefix)));
    const rids = new Set(rules.map((r) => r.id));
    const lessons = c.lessons.filter((l) => l.ruleIds.some((r) => rids.has(r))).length;
    const questions = c.questions.filter((q) => q.ruleIds.some((r) => rids.has(r))).length;
    const flashcards = c.flashcards.filter((f) => f.ruleIds.some((r) => rids.has(r))).length;
    const tableNo = t.part === 'I' && t.chapter === 'B' ? ({ '9': 'jump', '11': 'balance', '13': 'rotation' } as Record<string, string>)[t.num] : undefined;
    const dbEls = tableNo ? c.db.filter((d) => d.group === tableNo) : [];
    const figures = dbEls.length;
    const hasReview = rules.some((r) => r.status === 'needs_review' || r.reviewNote) || dbEls.some((d) => d.status === 'needs_review');
    let status: VerifStatus = 'extracted';
    if (rules.length || (dbEls.length && dbEls.some((d) => d.variantFr))) status = 'content';
    if (hasReview) status = 'needs_review';
    if (!paragraphs) status = 'untreated';
    const remaining = paragraphsWithContent >= paragraphs && paragraphs > 0
      ? (hasReview ? tr('Points signalés à vérifier') : tr('Vérification humaine finale'))
      : tr('{n} paragraphe(s) sans contenu pédagogique', { n: paragraphs - paragraphsWithContent });
    void cited;
    return { id: t.id, title: (t.title ?? `#${t.num}`).slice(0, 70), page: t.page, part: t.part, paragraphs, paragraphsWithContent, rules: rules.length, lessons, questions, flashcards, figures, dbElements: dbEls.length, status, remaining };
  });
}
