import type { ContentBundle, DbElement, Question } from '../domain/types';
import { t as tr } from '../i18n/i18n';
import { classifyDeviation, juryDeduction, componentScore, timePenalty, finalScore, round2 } from '../engine/scoring';

/**
 * Question generators: every answer is COMPUTED from official data (DB tables) or from the
 * deterministic engine, so the bank is large without inventing anything. Generated questions are
 * deterministic for a given seed (reproducible and testable).
 */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length)];
const shuffle = <T,>(r: () => number, a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const f2 = (n: number) => n.toFixed(2);

type Gen = (c: ContentBundle, seed: number) => Question | null;

/** Value of a DB (jump, balance or rotation) from its official row + figure. Distractors = neighbouring values. */
const SUB = { jump: 'sauts', balance: 'equilibres', rotation: 'rotations' } as const;
const TABLE = { jump: 'tableau des sauts', balance: 'tableau des équilibres', rotation: 'tableau des rotations' } as const;
const table = (g: keyof typeof TABLE) => tr(TABLE[g]);
const dbValue: Gen = (c, seed) => {
  const r = rng(seed);
  const pool = c.db.filter((d) => d.group !== 'jump' || d.variantConfidence === 'high');
  const e = pick(r, pool);
  const values = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8];
  const rowVals = c.db.filter((d) => d.group === e.group && d.row === e.row).map((d) => d.value);
  const distract = shuffle(r, values.filter((v) => v !== e.value).sort((a, b) => Math.abs(a - e.value) - Math.abs(b - e.value)).slice(0, 4)).slice(0, 3);
  const choices = shuffle(r, [e.value, ...distract]).map((v) => ({ id: f2(v), text: `${f2(v)} p.`, why: rowVals.includes(v) && v !== e.value ? tr('C’est la valeur d’une autre case de la même ligne.') : undefined }));
  const desc = e.variantFr ?? e.rowFr ?? e.rowTextEn;
  return { id: `g-dbval-${e.code}`, type: 'single', module: 'db', submodule: SUB[e.group], level: 3, skill: 'calc', ruleIds: ['DB-VAL-01'], generated: true, origin: 'official',
    prompt: `${tr('Quelle est la valeur de cette DB (case montrée sur la figure) ?')}\n${desc} (${tr('ligne {r} du {t}', { r: e.row, t: table(e.group) })})`,
    choices, answer: [f2(e.value)], figure: { page: e.page, bbox: e.cellBbox },
    explanation: `${e.code} = ${f2(e.value)} p. (${table(e.group)}, p. ${e.page}). ${tr('Astuce : le dernier chiffre du code donne la valeur en dixièmes.')}` };
};

/** Identify a jump from the official figure (rendered from the user's PDF). */
const dbFigure: Gen = (c, seed) => {
  const r = rng(seed);
  const jumps = c.db.filter((d) => d.group === 'jump' && d.variantConfidence === 'high');
  const e = pick(r, jumps);
  const others = shuffle(r, jumps.filter((d) => d.row !== e.row && d.variantFr !== e.variantFr)).slice(0, 3);
  const choices = shuffle(r, [e, ...others]).map((d) => ({ id: d.code, text: d.variantFr! }));
  return { id: `g-dbfig-${e.code}`, type: 'single', module: 'db', submodule: 'sauts', level: 2, skill: 'visual', ruleIds: ['DB-DEF-01'], generated: true, origin: 'official',
    prompt: tr('Figure officielle (symbole + dessin) : de quel saut s’agit-il ?'), figure: { page: e.page, bbox: e.cellBbox },
    choices, answer: [e.code], explanation: `${e.code} : ${e.variantFr}, ${f2(e.value)} p. (p. ${e.page}).` };
};

/** Shape deviation on a parametric illustration (original SVG): validity + E penalty. */
const deviation: Gen = (_c, seed) => {
  const r = rng(seed);
  const shape = pick(r, [
    { pose: 'splitLeap', name: tr('Saut écart'), code: '1.2103', seg: tr('l’ouverture des jambes') },
    { pose: 'stagLeap', name: tr('Saut de biche'), code: '1.2702', seg: tr('l’ouverture des jambes') },
    { pose: 'arabesque', name: tr('Équilibre arabesque'), code: '2.902', seg: tr('la jambe libre (sous l’horizontale)') },
    { pose: 'passe', name: tr('Équilibre passé'), code: '2.101', seg: tr('la cuisse (sous l’horizontale)') },
  ]);
  const dev = pick(r, [0, 4, 8, 10, 12, 15, 18, 20, 25, 30, 35]);
  const cl = classifyDeviation(dev);
  const label = (v: boolean, p: number) => `${v ? tr('Valide') : tr('Non valide')}${p ? ` · E ${f2(p)}` : ` · ${tr('pas de pénalité de forme')}`}`;
  const opts: [boolean, number][] = [[true, 0], [true, 0.1], [true, 0.3], [false, 0.5]];
  const key = (v: boolean, p: number) => `${v ? 'v' : 'nv'}-${f2(p)}`;
  const correct = label(cl.dbValid, cl.ePenalty);
  const annotate = shape.pose.endsWith('Leap') ? ['opening', 'horizontal'] : ['horizontal'];
  return { id: `g-dev-${shape.pose}-${dev}`, type: 'single', module: 'db', submodule: 'generalites', level: 3, skill: 'visual', ruleIds: ['DB-VAL-02'], generated: true, origin: 'fictional',
    prompt: tr('{n} : l’angle est indiqué sur l’illustration. Écart mesuré pour {s} : {d}°. Décision ?', { n: shape.name, s: shape.seg, d: dev }),
    visual: { type: 'pose', pose: shape.pose, params: { dev }, annotate, label: tr('{n}, écart {d}°', { n: shape.name, d: dev }) },
    choices: opts.map(([v, p]) => ({ id: key(v, p), text: label(v, p) })), answer: [key(cl.dbValid, cl.ePenalty)],
    explanation: `${tr('{d}° d’écart :', { d: dev })} ${tr(cl.cls === 'none' ? 'aucun écart' : cl.cls === 'small' ? 'écart faible (≤10°)' : cl.cls === 'medium' ? 'écart moyen (11-20°)' : 'écart important (>20°)')} → ${correct}. ${tr('Pénalité par segment incorrect (#2.5.2-2.5.4).')}` };
};

/** A/E final score from 4 judges. */
const jury: Gen = (_c, seed) => {
  const r = rng(seed);
  const comp = pick(r, ['A', 'E'] as const);
  const base = Math.round(5 + r() * 20) / 10; // 0.5..2.5
  const deds = [0, 1, 2, 3].map(() => round2(Math.max(0, base + Math.round((r() - 0.5) * 8) / 10)));
  const j = juryDeduction(deds);
  const score = componentScore(j.value);
  return { id: `g-jury-${comp}-${deds.join('-')}`, type: 'numeric', module: 'fondamentaux', submodule: 'note', level: 3, skill: 'calc', ruleIds: ['F-JURY-07', 'F-JURY-08'], generated: true, origin: 'fictional',
    prompt: tr('Déductions des 4 juges {c} : {d}. Quelle est la note {c} ?', { c: comp, d: deds.map(f2).join(' ; ') }), answer: [f2(score)], tolerance: 0.001,
    explanation: tr('On élimine {h} (plus haute) et {l} (plus basse). Moyenne de {k} = {m}. Note {c} = 10.00 − {m} = {s}.', { h: f2(j.dropped[1]), l: f2(j.dropped[0]), k: j.kept.map(f2).join(` ${tr('et')} `), m: f2(j.value), c: comp, s: f2(score) }) };
};

/** Time penalty (over-time only, or whole-second under-time: the only cases illustrated by the Code). */
const time: Gen = (_c, seed) => {
  const r = rng(seed);
  const over = r() < 0.65;
  const sec = over ? 90 + Math.floor(r() * 6) + Math.round(r() * 99) / 100 : 75 - 1 - Math.floor(r() * 4);
  const tp = timePenalty(sec);
  const fmt = (s: number) => `${Math.floor(s / 60)}’${(s % 60).toFixed(over ? 2 : 0).padStart(over ? 5 : 2, '0')}`;
  return { id: `g-time-${sec}`, type: 'numeric', module: 'fondamentaux', submodule: 'note', level: 3, skill: 'calc', ruleIds: ['F-TIME-03', 'F-PROG-02'], generated: true, origin: 'fictional',
    prompt: tr('Exercice individuel chronométré à {t}. Pénalité de temps (en points) ?', { t: fmt(sec) }), answer: [f2(tp.penalty)], tolerance: 0.001,
    explanation: tr(over ? 'Secondes entières : {n} seconde(s) au-delà de 1’30” × 0.05 = {p} p.' : 'Secondes entières : {n} seconde(s) en dessous de 1’15” × 0.05 = {p} p.', { n: tp.seconds, p: f2(tp.penalty) }) };
};

/** Full final score. */
const final: Gen = (_c, seed) => {
  const r = rng(seed);
  const db = Math.round((3 + r() * 4) * 10) / 10, da = Math.round((3 + r() * 6) * 10) / 10;
  const a = round2(10 - Math.round((10 + r() * 20)) / 10), e = round2(10 - Math.round((10 + r() * 25)) / 20 * 2);
  const pens = pick(r, [[], [{ t: tr('ligne'), v: 0.3 }], [{ t: tr('temps (2 s)'), v: 0.1 }], [{ t: tr('ligne'), v: 0.3 }, { t: tr('juge responsable (tenue)'), v: 0.3 }]]);
  const pen = round2(pens.reduce((s, p) => s + p.v, 0));
  const fs = finalScore(round2(db + da), a, e, pen);
  return { id: `g-final-${db}-${da}-${a}-${e}-${pen}`, type: 'numeric', module: 'fondamentaux', submodule: 'note', level: 3, skill: 'calc', ruleIds: ['F-NOTE-01', 'F-JURY-06'], generated: true, origin: 'fictional',
    prompt: `${tr('DB commune {db}, DA commune {da}', { db: f2(db), da: f2(da) })}, A ${f2(a)}, E ${f2(e)}${pens.length ? `, ${tr('pénalités :')} ${pens.map((p) => `${p.t} ${f2(p.v)}`).join(', ')}` : `, ${tr('aucune pénalité')}`}. ${tr('Note finale ?')}`,
    answer: [f2(fs)], tolerance: 0.001, visual: { type: 'scorecard', d: round2(db + da), a, e, pen },
    explanation: `D = ${f2(db)} + ${f2(da)} = ${f2(db + da)}. ${tr('Finale')} = ${f2(db + da)} + ${f2(a)} + ${f2(e)} − ${f2(pen)} = ${f2(fs)}.` };
};

/** Compare two jumps of the same row: which is worth more? */
const compare: Gen = (c, seed) => {
  const r = rng(seed);
  const rows = new Map<number, DbElement[]>();
  for (const d of c.db.filter((x) => x.group === 'jump' && x.variantConfidence === 'high')) rows.set(d.row, [...(rows.get(d.row) ?? []), d]);
  const multi = [...rows.values()].filter((v) => v.length >= 2);
  const [a, b] = shuffle(r, pick(r, multi)).slice(0, 2);
  const hi = a.value > b.value ? a : b;
  return { id: `g-cmp-${a.code}-${b.code}`, type: 'single', module: 'db', submodule: 'sauts', level: 2, skill: 'theory', ruleIds: ['DB-SAME-01'], generated: true, origin: 'official',
    prompt: tr('Ces deux difficultés sont dans la même ligne du tableau. Laquelle a la plus haute valeur ?'),
    choices: [a, b].map((d) => ({ id: d.code, text: d.variantFr! })), answer: [hi.code],
    explanation: `${a.code} = ${f2(a.value)} p. ; ${b.code} = ${f2(b.value)} p. ${tr('Même ligne mais cases différentes : ce sont 2 DB différentes (#2.4.1).')}` };
};


/** Value of a DA base for a given apparatus (tables #5.8-5.11, annex #7.3). */
const APP_FR: Record<string, string> = { cerceau: 'Cerceau', ballon: 'Ballon', massues: 'Massues', ruban: 'Ruban', corde: 'Corde (juniors)' };
const daValue: Gen = (c, seed) => {
  const bases = c.daBases ?? [];
  if (!bases.length) return null;
  const r = rng(seed);
  const b = pick(r, bases);
  const choices = [0.2, 0.3, 0.4].map((v) => ({ id: f2(v), text: `${f2(v)} p.` }));
  return { id: `g-daval-${b.apparatus}-${bases.indexOf(b)}`, type: 'single', module: 'da', submodule: b.apparatus, level: 2, skill: 'theory', ruleIds: ['DA-VAL-01'], generated: true, origin: 'official',
    prompt: tr('{a} : combien vaut la base de DA « {b} » ?', { a: tr(APP_FR[b.apparatus]), b: b.name }), choices, answer: [f2(b.value)],
    explanation: tr('{b} : {v} p. (tableau des DA, p. {p}). Avec 2 critères disponibles réussis, la DA vaut la valeur de sa base.', { b: b.name, v: f2(b.value), p: b.page }) };
};

export const generators: Record<string, { gen: Gen; module: string; skill: string }> = {
  dbValue: { gen: dbValue, module: 'db', skill: 'calc' },
  dbFigure: { gen: dbFigure, module: 'db', skill: 'visual' },
  deviation: { gen: deviation, module: 'db', skill: 'visual' },
  jury: { gen: jury, module: 'fondamentaux', skill: 'calc' },
  time: { gen: time, module: 'fondamentaux', skill: 'calc' },
  final: { gen: final, module: 'fondamentaux', skill: 'calc' },
  compare: { gen: compare, module: 'db', skill: 'theory' },
  daValue: { gen: daValue, module: 'da', skill: 'theory' },
};

export function generate(c: ContentBundle, name: keyof typeof generators | string, seed: number) {
  return generators[name]?.gen(c, seed) ?? null;
}
