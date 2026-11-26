import { describe, expect, it } from 'vitest';
import { Rating } from 'ts-fsrs';
import { exportProgress, importProgress, kvGet, kvSet, resetProgress } from '../storage/db';
import { allCardStates, review } from '../learning/srs';
import { masteryFromAttempts } from '../learning/mastery';
import type { Attempt } from '../storage/db';

describe('local storage, SRS and mastery', () => {
  it('FSRS: "À revoir" puts the card in the error collection; it leaves after later good reviews', async () => {
    const t0 = new Date('2026-01-01T10:00:00Z');
    let s = await review('c1', Rating.Again, t0);
    expect(s.inErrorDeck).toBe(true);
    s = await review('c1', Rating.Good, new Date(+t0 + 600e3));
    s = await review('c1', Rating.Good, new Date(+t0 + 86400e3));
    s = await review('c1', Rating.Good, new Date(+t0 + 5 * 86400e3));
    expect(s.inErrorDeck).toBe(false);
    expect(new Date(s.card.due).getTime()).toBeGreaterThan(+t0 + 5 * 86400e3);
  });
  it('export → reset → import restores progress (dates revived), but not the PDF info', async () => {
    await kvSet('pdfInfo', { name: 'x.pdf', pages: 235, size: 1, added: 1 });
    await kvSet('settings', { theme: 'dark', dailyGoal: 15, fontScale: 1 });
    const data = JSON.parse(JSON.stringify(await exportProgress()));
    expect(data.kv.some(([k]: [string]) => k === 'pdfInfo')).toBe(false);
    await resetProgress();
    expect(await allCardStates()).toHaveLength(0);
    expect(await kvGet('pdfInfo', null)).not.toBeNull(); // the local PDF survives a reset
    await importProgress(data);
    const cards = await allCardStates();
    expect(cards.length).toBe(1);
    expect(cards[0].card.due).toBeInstanceOf(Date);
    expect((await kvGet<any>('settings', null)).dailyGoal).toBe(15);
  });
  it('rejects foreign files', async () => {
    await expect(importProgress({ hello: 1 })).rejects.toThrow();
  });
  it('mastery needs time: one correct answer is never "acquis"', () => {
    const D = 86400000;
    const a = (ts: number, correct = true) => ({ ts, correct } as Attempt);
    expect(masteryFromAttempts([a(0)], false)).toBe(2);
    expect(masteryFromAttempts([a(0), a(1000)], false)).toBe(2);
    expect(masteryFromAttempts([a(0), a(D)], false)).toBe(3);
    expect(masteryFromAttempts([a(0), a(3 * D), a(8 * D)], false)).toBe(4);
    expect(masteryFromAttempts([a(0), a(3 * D), a(8 * D), a(9 * D, false)], false)).toBe(3);
    expect(masteryFromAttempts([], true)).toBe(1);
  });
});
