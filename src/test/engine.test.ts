import { describe, expect, it } from 'vitest';
import { classifyDeviation, finalScore, highestDb, juryDeduction, linePenalty, lossOfApparatusPenalty, missingGroupPenalty, timePenalty } from '../engine/scoring';

describe('scoring engine (cites the Code paragraph in each comment)', () => {
  it('4 judges: highest and lowest dropped, average of the 2 middle (I.A.2)', () => {
    const r = juryDeduction([1.2, 1.4, 1.5, 2.0]);
    expect(r.value).toBe(1.45);
    expect(r.dropped.sort()).toEqual([1.2, 2.0]);
  });
  it('time: full seconds only, 0.05 per second (official example 1’30.99 / 1’31.00)', () => {
    expect(timePenalty(90.99).penalty).toBe(0);
    expect(timePenalty(91).penalty).toBe(0.05);
    expect(timePenalty(92.3)).toMatchObject({ penalty: 0.1, seconds: 2, ambiguous: false });
  });
  it('time: under-time with a fraction is flagged as ambiguous, not decided silently', () => {
    expect(timePenalty(74.5).ambiguous).toBe(true);
    expect(timePenalty(74).ambiguous).toBe(false);
  });
  it('shape deviations: ≤10° small 0.10, ≤20° medium 0.30, >20° large 0.50 + DB invalid', () => {
    expect(classifyDeviation(10)).toMatchObject({ cls: 'small', ePenalty: 0.1, dbValid: true });
    expect(classifyDeviation(15)).toMatchObject({ cls: 'medium', ePenalty: 0.3, dbValid: true });
    expect(classifyDeviation(21)).toMatchObject({ cls: 'large', ePenalty: 0.5, dbValid: false });
  });
  it('8 highest DB counted; 0.30 per missing group', () => {
    expect(highestDb([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]).total).toBe(4.4);
    expect(missingGroupPenalty({ jump: true, balance: false, rotation: false }).penalty).toBe(0.6);
  });
  it('line: 0.30 each time; two clubs over two lines count twice', () => {
    expect(linePenalty([{ kind: 'leave' }])).toBe(0.3);
    expect(linePenalty([{ kind: 'clubs-same-line' }])).toBe(0.3);
    expect(linePenalty([{ kind: 'clubs-two-lines' }])).toBe(0.6);
  });
  it('loss of apparatus', () => {
    expect(lossOfApparatusPenalty(2)).toBe(0.7);
    expect(lossOfApparatusPenalty(3)).toBe(1);
    expect(lossOfApparatusPenalty(0, { outside: true })).toBe(1);
  });
  it('final score is computed in hundredths (no float drift)', () => {
    expect(finalScore(8.3, 7.9, 7.65, 0.35)).toBe(23.5);
    expect(finalScore(0.1, 0.2, 0, 0)).toBe(0.3);
  });
});
