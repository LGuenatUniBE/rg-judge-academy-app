/**
 * Deterministic scoring engine. Every function cites the paragraph of the Code it implements
 * (edition "valid from 1st April 2025"; ids = part.chapter.number of paragraphs.json).
 * Points are handled in hundredths (integers) internally to avoid floating point drift.
 */
export const toC = (p: number) => Math.round(p * 100);
export const fromC = (c: number) => c / 100;
export const round2 = (p: number) => Math.round(p * 100) / 100;

/**
 * Final jury deduction for A or E (I.A.3.5.2-3.5.3, I.A.3.6.2-3.6.3).
 * 4 judges: drop highest and lowest, average the 2 remaining.
 * 2-3 judges: average all.
 * Note: the Code of Points does not specify rounding of a 3-judge average; `exact` tells the caller
 * whether the result is exact in hundredths.
 */
export function juryDeduction(deductions: number[]): { value: number; kept: number[]; dropped: number[]; exact: boolean } {
  const n = deductions.length;
  if (n < 2 || n > 4) throw new Error('Le Code prévoit 2 à 4 juges A/E (#3.5.2-3.5.3, #3.6.2-3.6.3).');
  const c = deductions.map(toC);
  if (n === 4) {
    const sorted = [...c].sort((a, b) => a - b);
    const kept = sorted.slice(1, 3);
    const sum = kept[0] + kept[1];
    return { value: sum / 200, kept: kept.map(fromC), dropped: [fromC(sorted[0]), fromC(sorted[3])], exact: true };
  }
  const sum = c.reduce((a, b) => a + b, 0);
  const exact = sum % n === 0;
  return { value: sum / n / 100, kept: deductions, dropped: [], exact };
}

/** A or E score = 10.00 - final deduction (I.A.3.5.4, I.A.3.6.4). Not clamped: the Code does not state it here. */
export const componentScore = (finalDeduction: number) => round2(10 - finalDeduction);

/** Final D = common DB + common DA (I.A.3.4.5). */
export const dScore = (db: number, da: number) => round2(db + da);

/** Final score = D + A + E; penalties are deducted from the final score (I.A.5.2, I.A.14). */
export const finalScore = (d: number, a: number, e: number, penalties = 0) => fromC(toC(d) + toC(a) + toC(e) - toC(penalties));

/**
 * Time penalty (I.A.1.2.2 length 1'15"-1'30"; I.A.2.3 full second increments, 0.05 p. per second).
 * Official example: 1'30.99 = no penalty, 1'31.00 = 0.05.
 * Under-time with a fractional part (e.g. 1'14.50) is NOT illustrated by the Code: flagged as ambiguous.
 */
export function timePenalty(durationSec: number, min = 75, max = 90): { penalty: number; seconds: number; ambiguous: boolean } {
  const whole = Math.floor(durationSec);
  if (whole > max) {
    const s = whole - max;
    return { penalty: fromC(5 * s), seconds: s, ambiguous: false };
  }
  if (durationSec < min) {
    const frac = durationSec !== whole;
    const s = min - whole; // counted in full seconds
    return { penalty: fromC(5 * s), seconds: s, ambiguous: frac };
  }
  return { penalty: 0, seconds: 0, ambiguous: false };
}

export type DeviationClass = 'none' | 'small' | 'medium' | 'large';

/**
 * Shape deviation of a body segment in a DB (I.B.2.5.2-2.5.4; E table I.D.3.1).
 * <=10° small (DB valid, E 0.10) ; 11-20° medium (DB valid, E 0.30) ; >20° large (DB not valid, E 0.50).
 * The Code notes angles are a guideline (Explanations after I.B.2.5.5).
 */
export function classifyDeviation(deg: number): { cls: DeviationClass; dbValid: boolean; ePenalty: number } {
  if (deg <= 0) return { cls: 'none', dbValid: true, ePenalty: 0 };
  if (deg <= 10) return { cls: 'small', dbValid: true, ePenalty: 0.1 };
  if (deg <= 20) return { cls: 'medium', dbValid: true, ePenalty: 0.3 };
  return { cls: 'large', dbValid: false, ePenalty: 0.5 };
}

/** Penalty for each missing Body Difficulty group not attempted (I.B.2.3.3): 0.30 p. each. */
export function missingGroupPenalty(attempted: { jump: boolean; balance: boolean; rotation: boolean }) {
  const missing = (Object.keys(attempted) as (keyof typeof attempted)[]).filter((k) => !attempted[k]);
  return { penalty: fromC(30 * missing.length), missing };
}

/** The 8 highest DB are counted (I.B.2.3.1). */
export function highestDb(values: number[], count = 8) {
  const sorted = [...values].sort((a, b) => b - a);
  const counted = sorted.slice(0, count);
  return { counted, total: fromC(counted.reduce((s, v) => s + toC(v), 0)) };
}

/** Line penalty: 0.30 p. each time (I.A.7.2-7.4). Two Clubs lost simultaneously outside the same line = 1 time. */
export function linePenalty(events: { kind: 'touch' | 'leave' | 'finish-outside' | 'clubs-same-line' | 'clubs-two-lines' | 'clubs-consecutive' }[]) {
  let times = 0;
  for (const e of events) {
    if (e.kind === 'clubs-two-lines' || e.kind === 'clubs-consecutive') times += 2;
    else times += 1;
  }
  return fromC(30 * times);
}

/** Execution penalties for loss of apparatus (I.D.5.1 table, "Large 0.50 or more" column). */
export const LOSS_PENALTIES = {
  noTravel: 0.5, // entry without explicit number: value of the "Large 0.50" column (interpretation, flagged in rules)
  steps1to2: 0.7,
  steps3plus: 1.0,
  outsideFloor: 1.0,
  replacementInside: 1.0,
  endNoRetrieval: 1.0,
} as const;

export function lossOfApparatusPenalty(steps: number, opts: { outside?: boolean } = {}) {
  if (opts.outside) return LOSS_PENALTIES.outsideFloor;
  if (steps <= 0) return LOSS_PENALTIES.noTravel;
  if (steps <= 2) return LOSS_PENALTIES.steps1to2;
  return LOSS_PENALTIES.steps3plus;
}

/** Imprecise trajectory and catch in flight (I.D.5.1, I.D.2.3.3: only the highest penalty of the line). */
export function impreciseTrajectoryPenalty(steps: number) {
  if (steps <= 2) return 0.1;
  if (steps <= 4) return 0.3;
  return 0.5;
}

/** Loss of balance (I.D.3.1). */
export const BALANCE_PENALTIES = { withoutTravel: 0.1, withTravel: 0.3, support: 0.5, fall: 0.7 } as const;
