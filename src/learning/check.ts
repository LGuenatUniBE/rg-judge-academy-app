import type { Question } from '../domain/types';

export type Given = string[]; // choice ids, typed text, ordered ids, or "left=>right" pairs

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
const num = (s: string) => parseFloat(s.replace(',', '.').replace(/[^\d.\-]/g, ''));

export function checkAnswer(q: Question, given: Given): boolean {
  switch (q.type) {
    case 'single':
    case 'truefalse':
      return given.length === 1 && q.answer.includes(given[0]);
    case 'multi': {
      const a = new Set(q.answer), g = new Set(given);
      return a.size === g.size && [...a].every((x) => g.has(x));
    }
    case 'numeric': {
      const v = num(given[0] ?? '');
      if (Number.isNaN(v)) return false;
      return q.answer.some((a) => Math.abs(num(a) - v) <= (q.tolerance ?? 0.001));
    }
    case 'text':
    case 'cloze':
      return q.answer.some((a) => norm(a) === norm(given[0] ?? ''));
    case 'order':
      return given.length === q.answer.length && given.every((g, i) => g === q.answer[i]);
    case 'match': {
      const pairs = q.pairs ?? [];
      if (given.length !== pairs.length) return false;
      return pairs.every((p) => given.includes(`${p.left}=>${p.right}`) || given.some((g) => g.startsWith(p.left + '=>') && g.split('=>')[1].trim() === p.right.trim()));
    }
  }
}

export function answerText(q: Question): string {
  if (q.choices && (q.type === 'single' || q.type === 'multi' || q.type === 'truefalse')) return q.choices.filter((c) => q.answer.includes(c.id)).map((c) => c.text).join(' · ');
  if (q.type === 'order') return q.answer.map((id) => q.choices?.find((c) => c.id === id)?.text ?? id).join(' → ');
  if (q.type === 'match') return (q.pairs ?? []).map((p) => `${p.left} → ${p.right.trim()}`).join(' ; ');
  return q.answer[0];
}
