import { db, kvGet, kvSet, type Attempt, type SessionLog } from './db';
import { markError, markSuccess } from '../learning/srs';
import type { Question } from '../domain/types';

export async function recordAttempt(q: Question, correct: boolean, ms: number, mode: Attempt['mode'], given?: string[]) {
  const d = await db();
  await d.add('attempts', { ts: Date.now(), itemId: q.id, kind: 'question', module: q.module, submodule: q.submodule, level: q.level, skill: q.skill, ruleIds: q.ruleIds, correct, ms, mode, given: given?.join(' | ') });
  // wrong answers feed the personal error collection (spaced repetition); generated questions are saved to be re-asked
  if (!correct) {
    if (q.generated) await kvSet(`genq:${q.id}`, q);
    await markError(`q:${q.id}`);
  } else {
    const prev = await d.get('cards', `q:${q.id}`);
    if (prev) await markSuccess(`q:${q.id}`);
  }
  await touchDay();
}

export async function savedQuestion(id: string) {
  return kvGet<Question | null>(`genq:${id}`, null);
}

export async function logSession(s: SessionLog) {
  await (await db()).add('sessions', s);
  await touchDay();
}

export async function touchDay() {
  const days = new Set(await kvGet<number[]>('activeDays', []));
  days.add(Math.floor(Date.now() / 86400000));
  await kvSet('activeDays', [...days]);
}

export async function allAttempts() { return (await db()).getAll('attempts'); }
export async function allSessions() { return (await db()).getAll('sessions'); }

export async function markLessonSeen(id: string, completed: boolean) {
  const d = await db();
  const prev = await d.get('lessonsSeen', id);
  await d.put('lessonsSeen', { id, ts: Date.now(), completed: completed || !!prev?.completed });
  await touchDay();
}
export async function seenLessons() { return (await db()).getAll('lessonsSeen'); }

export interface Settings { theme: 'auto' | 'light' | 'dark'; dailyGoal: 5 | 10 | 15 | 20 | 30; fontScale: number; placement?: Record<string, number> }
export const DEFAULT_SETTINGS: Settings = { theme: 'auto', dailyGoal: 10, fontScale: 1 };
export const getSettings = () => kvGet<Settings>('settings', DEFAULT_SETTINGS).then((s) => ({ ...DEFAULT_SETTINGS, ...s }));
export const saveSettings = (s: Settings) => kvSet('settings', s);

export async function toggleFavorite(id: string, type: 'rule' | 'paragraph' | 'db') {
  const d = await db();
  if (await d.get('favorites', id)) { await d.delete('favorites', id); return false; }
  await d.put('favorites', { id, type, added: Date.now() });
  return true;
}
export async function favorites() { return (await db()).getAll('favorites'); }
export async function getNote(id: string) { return (await db()).get('notes', id); }
export async function setNote(id: string, text: string) { await (await db()).put('notes', { ruleId: id, text, updated: Date.now() }); }
