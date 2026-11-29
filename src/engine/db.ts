import type { DbElement, ScenarioElement } from '../domain/types';
import { t as tr } from '../i18n/i18n';
import { classifyDeviation, fromC, toC, BALANCE_PENALTIES, LOSS_PENALTIES, missingGroupPenalty, highestDb } from './scoring';

export interface DbVerdict {
  elementId: string;
  code?: string;
  valid: boolean;
  value: number;
  reasons: { text: string; ref: string }[];
  ePenalties: { text: string; amount: number; ref: string }[];
}

/**
 * Evaluate one observed DB (I.B.2.4-2.7, I.B.8, I.D.3.1). Deterministic, only formalised criteria.
 * `seenCodes` = DB codes already validated earlier in the exercise (repetition rule I.B.2.4.2).
 */
export function evaluateDb(el: ScenarioElement, table: Map<string, DbElement>, seenCodes: Set<string>, inSeries = false): DbVerdict {
  const v: DbVerdict = { elementId: el.id, code: el.dbCode, valid: true, value: 0, reasons: [], ePenalties: [] };
  const db = el.dbCode ? table.get(el.dbCode) : undefined;
  if (!db) {
    v.valid = false;
    v.reasons.push({ text: tr('Élément absent des tableaux de difficultés : aucune valeur.'), ref: 'I.B.1.3' });
    return v;
  }
  for (const d of el.deviations ?? []) {
    const c = classifyDeviation(d.degrees);
    if (c.cls === 'none') continue;
    v.ePenalties.push({ text: `${tr(c.cls === 'small' ? 'Écart faible' : c.cls === 'medium' ? 'Écart moyen' : 'Écart important')} (${d.degrees}°) : ${d.segment}`, amount: c.ePenalty, ref: 'I.B.2.5.2' });
    if (!c.dbValid) {
      v.valid = false;
      v.reasons.push({ text: tr("Écart de plus de 20° ({s}) : la forme n'est pas suffisamment reconnaissable.", { s: d.segment }), ref: 'I.B.2.5.4' });
    }
  }
  if (el.outsideStart) { v.valid = false; v.reasons.push({ text: tr('Difficulté commencée hors du praticable : non évaluée.'), ref: 'I.A.7.6.1' }); }
  if (el.afterMusic) { v.valid = false; v.reasons.push({ text: tr('Une partie de la difficulté est exécutée après la fin de la musique.'), ref: 'I.B.2.7' }); }
  if (el.landingOnKnee) { v.valid = false; v.reasons.push({ text: tr('Réception sur le(s) genou(x).'), ref: 'I.B.2.7' }); }
  if (el.lossOfBalance === 'support') {
    v.valid = false;
    v.reasons.push({ text: tr("Perte d'équilibre avec appui sur 1 ou 2 mains ou sur l'engin."), ref: 'I.B.2.7' });
    v.ePenalties.push({ text: tr("Perte d'équilibre avec appui (mains ou engin)"), amount: BALANCE_PENALTIES.support, ref: 'I.D.3.1' });
  }
  if (el.lossOfBalance === 'fall') {
    v.valid = false;
    v.reasons.push({ text: tr("Perte totale d'équilibre avec chute."), ref: 'I.B.2.7' });
    v.ePenalties.push({ text: tr("Perte totale d'équilibre avec chute"), amount: BALANCE_PENALTIES.fall, ref: 'I.D.3.1' });
  }
  if (el.apparatusLost) {
    v.valid = false;
    v.reasons.push({ text: tr("Perte de l'engin pendant la difficulté."), ref: 'I.B.2.7' });
    v.ePenalties.push({ text: tr("Perte de l'engin (ici : sans déplacement)"), amount: LOSS_PENALTIES.noTravel, ref: 'I.D.5.1' });
  }
  if (el.apparatusElementValid === false) {
    v.valid = false;
    v.reasons.push({ text: tr("Pas d'élément technique d'engin valide (au moins 1 requis)."), ref: 'I.B.2.6.1' });
  }
  if (el.repeatedApparatusElement) {
    v.valid = false;
    v.reasons.push({ text: tr("Élément technique d'engin identique à celui d'une DB précédente."), ref: 'I.B.3.6.1.1' });
  }
  for (const f of el.extraEFaults ?? []) v.ePenalties.push({ text: f.label, amount: f.amount, ref: 'I.D.3.1' });
  if (v.valid && seenCodes.has(db.code) && !inSeries) {
    v.valid = false;
    v.reasons.push({ text: tr('Même DB (même case du tableau) déjà exécutée : répétition non valide (sans pénalité).'), ref: 'I.B.2.4.2' });
  }
  if (v.valid) {
    v.value = db.value;
    seenCodes.add(db.code);
    v.reasons.push({ text: tr('DB valide : {c} = {v} p. (tableau p. {p}).', { c: db.code, v: db.value.toFixed(2), p: db.page }), ref: db.group === 'jump' ? 'I.B.9' : db.group === 'balance' ? 'I.B.11' : 'I.B.13' });
  }
  return v;
}

export interface DbScoreSheet {
  verdicts: DbVerdict[];
  dbTotal: number;
  counted: number[];
  missingGroups: string[];
  groupPenalty: number;
  eTotal: number;
}

export function evaluateDbSequence(elements: ScenarioElement[], table: Map<string, DbElement>): DbScoreSheet {
  const seen = new Set<string>();
  const verdicts: DbVerdict[] = [];
  let prevCode: string | undefined;
  for (const el of elements) {
    const db = el.dbCode ? table.get(el.dbCode) : undefined;
    // a series = consecutive same jumps/pivots (I.B.2.4.3); only flag direct consecutive repetitions of jumps here
    const inSeries = !!db && db.group === 'jump' && prevCode === el.dbCode;
    verdicts.push(evaluateDb(el, table, seen, inSeries));
    prevCode = el.dbCode;
  }
  const attempted = { jump: false, balance: false, rotation: false };
  for (const el of elements) {
    const db = el.dbCode ? table.get(el.dbCode) : undefined;
    if (db) attempted[db.group] = true;
  }
  const { penalty, missing } = missingGroupPenalty(attempted);
  const { counted, total } = highestDb(verdicts.filter((x) => x.valid).map((x) => x.value));
  const eTotal = fromC(verdicts.reduce((s, x) => s + x.ePenalties.reduce((a, p) => a + toC(p.amount), 0), 0));
  return { verdicts, dbTotal: total, counted, missingGroups: missing, groupPenalty: penalty, eTotal };
}
