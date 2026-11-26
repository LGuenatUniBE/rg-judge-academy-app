import type { Scenario } from '../src/domain/types';

export const glossary = [
  { term: 'Difficulté corporelle', en: 'Difficulty of Body (DB)', fr: 'Saut, équilibre ou rotation des tableaux #9, #11, #13.', ref: 'I.B.2.1.1' },
  { term: 'Difficulté d’engin', en: 'Difficulty of Apparatus (DA)', fr: 'Difficulté évaluée par le sous-groupe DA (max 15, ordre chronologique).', ref: 'I.B.1.5' },
  { term: 'Élément dynamique avec rotation', en: 'Dynamic element with rotation (R)', fr: 'Élément avec grand lancer et rotations sous le vol, évalué par le sous-groupe DB (max 4).', ref: 'I.B.1.5' },
  { term: 'Saut', en: 'Jump / leap', fr: 'Groupe de DB : forme fixe et définie pendant le vol.', ref: 'I.B.8.1.1' },
  { term: 'Équilibre', en: 'Balance', fr: 'Groupe de DB (tableau #11).', ref: 'I.B.10' },
  { term: 'Rotation', en: 'Rotation', fr: 'Groupe de DB (tableau #13), normalement sur relevé.', ref: 'I.B.12' },
  { term: 'Saut écart', en: 'Split leap', fr: 'Écart de 180° au point le plus haut.', ref: 'I.B.8.13' },
  { term: 'Saut de biche', en: 'Stag leap', fr: 'Jambe avant fléchie au maximum, 180° entre les jambes.', ref: 'I.B.8.13' },
  { term: 'Anneau', en: 'Ring', fr: 'Le pied ou un segment de la jambe touche la tête (forme fermée).', ref: 'I.B.8.6' },
  { term: 'Cambré du tronc', en: 'Back bend of the trunk', fr: 'Tronc en arrière ; dans les sauts, la tête doit toucher la jambe.', ref: 'I.B.8.7' },
  { term: 'Série', en: 'Series', fr: '2 ou plusieurs sauts (ou pivots) identiques consécutifs, chacun compté comme 1 DB.', ref: 'I.B.2.4.3' },
  { term: 'Écart (de forme)', en: 'Deviation', fr: 'Différence angulaire d’un segment par rapport à la forme correcte : faible ≤10°, moyen 11-20°, important >20°.', ref: 'I.B.2.5.2' },
  { term: 'Élément technique d’engin', en: 'Apparatus technical element', fr: 'Maniement défini dans les tableaux #3.3-3.4, au moins 1 par DB.', ref: 'I.B.2.6.1' },
  { term: 'Grand lancer', en: 'High throw', fr: 'Plus de 2 fois la hauteur de la gymnaste debout.', ref: 'I.B.3.4.1' },
  { term: 'Petit lancer', en: 'Small throw', fr: 'Près du corps, pas plus de 2 hauteurs de la gymnaste, avec une phase de vol visible.', ref: 'I.B.3.4.2' },
  { term: 'Sous le vol', en: 'Under the flight', fr: 'DB exécutée pendant le vol d’un grand lancer.', ref: 'I.B.2.6.3' },
  { term: 'Engin statique', en: 'Static apparatus', fr: 'Engin tenu/serré 4 secondes ou plus.', ref: 'I.B.3.5.2' },
  { term: 'Juge responsable', en: 'Responsible judge', fr: 'DA1, chargée des pénalités du tableau #14 (hors temps et ligne).', ref: 'I.A.3.11' },
  { term: 'Jury supérieur', en: 'Superior Jury', fr: 'Voir Règlement technique ; sa présidente vérifie les pénalités du juge responsable.', ref: 'I.A.3.1' },
  { term: 'Praticable', en: 'Floor area', fr: '13 × 13 m, extérieur de la ligne.', ref: 'I.A.7.1' },
  { term: 'Exercice interrompu', en: 'Interrupted exercise', fr: 'Arrêt (engin cassé, blessure…) : A et E pénalisent 10.00 p.', ref: 'I.A.8.1' },
  { term: 'Notation symbolique', en: 'Symbol notation', fr: 'Écriture des éléments sous forme de symboles par les juges D.', ref: 'I.B.1.6' },
  { term: 'Relevé', en: 'Relevé', fr: 'Sur la demi-pointe.', ref: 'I.B.13' },
  { term: 'Passé', en: 'Passé', fr: 'Jambe libre fléchie, pied près du genou de la jambe d’appui ; dans les sauts, genou à l’horizontale.', ref: 'I.B.8.13' },
  { term: 'Swing technique', en: 'Swing technique (kip)', fr: 'Saut montrant 2 images au lieu d’une forme unique : pénalité E.', ref: 'I.D.2.1.5' },
];

/** FICTIONAL training scenarios. Codes reference the official tables; verdicts are computed by the engine. */
export const scenarios: Scenario[] = [
  {
    id: 'S-1', level: 'simple', title: 'Un saut écart à 168°', roles: ['DB', 'E'], ruleIds: ['DB-VAL-02', 'DB-APP-01'],
    intro: 'Exemple fictif. La gymnaste exécute un saut écart avec une grande circonvolution du ruban (élément technique valide). Ouverture mesurée : 168°.',
    elements: [{ id: 'e1', label: 'Saut écart, ouverture 168°, spirales valides', dbCode: '1.2103', deviations: [{ segment: 'ouverture des jambes', degrees: 12 }], apparatusElementValid: true, visual: { type: 'pose', pose: 'splitLeap', params: { dev: 12 }, annotate: ['opening'] } }],
  },
  {
    id: 'S-2', level: 'simple', title: 'Biche avec chute', roles: ['DB', 'E'], ruleIds: ['DB-INV-01'],
    intro: 'Exemple fictif. Saut de biche correct (forme parfaite) avec un élément technique d’engin valide, mais la gymnaste chute à la réception.',
    elements: [{ id: 'e1', label: 'Saut de biche, forme correcte, chute à la réception', dbCode: '1.2702', apparatusElementValid: true, lossOfBalance: 'fall', visual: { type: 'pose', pose: 'stagLeap', params: { dev: 0 } } }],
  },
  {
    id: 'S-3', level: 'intermediate', title: 'Séquence de 5 DB', roles: ['DB', 'E'], ruleIds: ['DB-SAME-01', 'DB-VAL-02', 'DB-APP-04', 'DB-REQ-02'],
    intro: 'Exemple fictif (ballon). Identifie chaque DB, sa validité, sa valeur et les pénalités E de forme. Les éléments d’engin sont décrits.',
    elements: [
      { id: 'e1', label: 'Saut écart (180°) avec rebond du ballon sous la jambe', dbCode: '1.2103', apparatusElementValid: true, visual: { type: 'pose', pose: 'splitLeap', params: { dev: 0 }, annotate: ['opening'] } },
      { id: 'e2', label: 'Équilibre arabesque, jambe 6° sous l’horizontale, roulement du ballon sur les bras', dbCode: '2.902', deviations: [{ segment: 'jambe libre', degrees: 6 }], apparatusElementValid: true, visual: { type: 'pose', pose: 'arabesque', params: { dev: 6 }, annotate: ['horizontal'] } },
      { id: 'e3', label: 'Saut de biche avec le MÊME rebond sous la jambe qu’en e1', dbCode: '1.2702', apparatusElementValid: true, repeatedApparatusElement: true, visual: { type: 'pose', pose: 'stagLeap', params: { dev: 0 } } },
      { id: 'e4', label: 'Pivot passé, rotation du ballon sur la main ; cuisse 15° sous l’horizontale', dbCode: '3.101', deviations: [{ segment: 'jambe libre (passé)', degrees: 15 }], apparatusElementValid: true, visual: { type: 'pose', pose: 'passe', params: { dev: 15 }, annotate: ['horizontal'] } },
      { id: 'e5', label: 'Saut écart à nouveau (même case que e1), isolé, avec un nouvel élément d’engin', dbCode: '1.2103', apparatusElementValid: true, visual: { type: 'pose', pose: 'splitLeap', params: { dev: 0 } } },
    ],
  },
  {
    id: 'S-4', level: 'advanced', title: 'Enchaînement fictif complet (DB + E)', roles: ['DB', 'E', 'Time', 'Line'], ruleIds: ['DB-REQ-01', 'DB-REQ-02', 'F-TIME-03', 'F-FLOOR-02', 'DB-VAL-02', 'DB-INV-01'],
    intro: 'Exemple fictif (cerceau). Choisis ton rôle. Les critères artistiques et les DA ne sont pas simulés ici (non déterminables à partir d’une description).', durationSec: 92.3, lineFaults: 1,
    elements: [
      { id: 'e1', label: 'Saut écart changé jambes tendues, écart 175°, passage dans le cerceau', dbCode: '1.2305', deviations: [{ segment: 'ouverture', degrees: 5 }], apparatusElementValid: true, visual: { type: 'pose', pose: 'splitLeap', params: { dev: 5 } } },
      { id: 'e2', label: 'Équilibre écart avant avec aide (180°), rotation du cerceau autour de la main', dbCode: '2.303', apparatusElementValid: true, visual: { type: 'pose', pose: 'frontSplitBalance', params: { dev: 0 } } },
      { id: 'e3', label: 'Pivot écart avant, 165°, roulement du cerceau sur le dos', dbCode: '3.403', deviations: [{ segment: 'ouverture', degrees: 15 }], apparatusElementValid: true, visual: { type: 'pose', pose: 'frontSplitBalance', params: { dev: 15 } } },
      { id: 'e4', label: 'Saut de biche avec anneau ; la tête touche le pied ; grand lancer', dbCode: '1.2704', apparatusElementValid: true },
      { id: 'e5', label: 'Saut cosaque jambe avant horizontale, réception sur les genoux', dbCode: '1.1501', apparatusElementValid: true, landingOnKnee: true, visual: { type: 'pose', pose: 'cossack', params: { dev: 0 } } },
      { id: 'e6', label: 'Équilibre attitude (2.1202) sans élément technique d’engin (cerceau tenu immobile)', dbCode: '2.1202', apparatusElementValid: false },
      { id: 'e7', label: 'Saut écart (180°), petit lancer et reprise', dbCode: '1.2103', apparatusElementValid: true },
      { id: 'e8', label: 'Pivot passé avec perte d’équilibre et appui de la main au sol', dbCode: '3.101', apparatusElementValid: true, lossOfBalance: 'support' },
      { id: 'e9', label: 'Équilibre arabesque, jambe 25° sous l’horizontale, rotation du cerceau', dbCode: '2.902', deviations: [{ segment: 'jambe libre', degrees: 25 }], apparatusElementValid: true, visual: { type: 'pose', pose: 'arabesque', params: { dev: 25 }, annotate: ['horizontal'] } },
    ],
  },
];
