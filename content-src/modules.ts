import type { ModuleDef } from '../src/domain/types';

/** Modules follow the exact structure of the Code (Part 1 Individual, Part 2 Group). */
export const modules: ModuleDef[] = [
  {
    id: 'fondamentaux', title: 'Fondamentaux', titleEn: 'Generalities', part: 'I', icon: 'fundamentals',
    description: 'Programme, durée, jury et rôles des juges, calcul de la note finale, praticable, engins, tenue, musique, discipline et pénalités du juge de temps, de ligne et du juge responsable.',
    paragraphPrefixes: ['I.A.'],
    submodules: [
      { id: 'programme', title: 'Programme et chronométrage', paragraphPrefixes: ['I.A.1', 'I.A.2'] },
      { id: 'jury', title: 'Jury et rôles des juges', paragraphPrefixes: ['I.A.3', 'I.A.4'] },
      { id: 'note', title: 'Calcul de la note finale', paragraphPrefixes: ['I.A.5', 'I.A.6'] },
      { id: 'praticable', title: 'Praticable et exercice interrompu', paragraphPrefixes: ['I.A.7', 'I.A.8'] },
      { id: 'engins', title: 'Engins (contrôle, remplacement, casse)', paragraphPrefixes: ['I.A.9'] },
      { id: 'tenue', title: 'Tenue, musique et discipline', paragraphPrefixes: ['I.A.10', 'I.A.11', 'I.A.12', 'I.A.13'] },
      { id: 'penalites', title: 'Tableau des pénalités (temps, ligne, responsable)', paragraphPrefixes: ['I.A.14'] },
    ],
  },
  {
    id: 'db', title: 'Difficultés corporelles', titleEn: 'Difficulty of Body (DB)', part: 'I', icon: 'db',
    description: 'Exigences, valeur, forme fixe et écarts, lien avec l’engin, sauts, équilibres et rotations, tableaux des difficultés.',
    paragraphPrefixes: ['I.B.1', 'I.B.2', 'I.B.7', 'I.B.8', 'I.B.9', 'I.B.10', 'I.B.11', 'I.B.12', 'I.B.13'],
    submodules: [
      { id: 'apercu', title: 'Vue d’ensemble de la Difficulté', paragraphPrefixes: ['I.B.1', 'I.B.7'] },
      { id: 'generalites', title: 'DB : exigences, valeur, validité', paragraphPrefixes: ['I.B.2'] },
      { id: 'sauts', title: 'Sauts (Jumps/leaps)', paragraphPrefixes: ['I.B.8', 'I.B.9'] },
      { id: 'equilibres', title: 'Équilibres (Balances)', paragraphPrefixes: ['I.B.10', 'I.B.11'] },
      { id: 'rotations', title: 'Rotations', paragraphPrefixes: ['I.B.12', 'I.B.13'] },
    ],
  },
  {
    id: 'engins', title: 'Technique des engins', titleEn: 'Apparatus technical groups', part: 'I', icon: 'apparatus',
    description: 'Groupes techniques par engin (cerceau, ballon, massues, ruban), groupes valables pour tous les engins, engin statique, éléments différents.',
    paragraphPrefixes: ['I.B.3'],
    submodules: [
      { id: 'cerceau', title: 'Cerceau (Hoop)', paragraphPrefixes: ['I.B.3.3.1'] },
      { id: 'ballon', title: 'Ballon (Ball)', paragraphPrefixes: ['I.B.3.3.2'] },
      { id: 'massues', title: 'Massues (Clubs)', paragraphPrefixes: ['I.B.3.3.3'] },
      { id: 'ruban', title: 'Ruban (Ribbon)', paragraphPrefixes: ['I.B.3.3.4'] },
      { id: 'tous', title: 'Tous engins : lancers, reprises, maniements, équilibres instables', paragraphPrefixes: ['I.B.3.1', 'I.B.3.2', 'I.B.3.4', 'I.B.3.5', 'I.B.3.6'] },
    ],
  },
  {
    id: 'r', title: 'Éléments dynamiques avec rotation', titleEn: 'Dynamic elements with rotation (R)', part: 'I', icon: 'rotation',
    description: 'Conditions de base, rotations sous le vol, critères additionnels, éléments pré-acrobatiques et rotations verticales.',
    paragraphPrefixes: ['I.B.4'],
    submodules: [{ id: 'r', title: 'R', paragraphPrefixes: ['I.B.4'] }],
  },
  {
    id: 'da', title: 'Difficultés d’engin', titleEn: 'Difficulty of Apparatus (DA)', part: 'I', icon: 'da',
    description: 'Bases, critères, valeurs, validité des DA, nouvelles DA originales.',
    paragraphPrefixes: ['I.B.5', 'I.B.6'],
    submodules: [{ id: 'da', title: 'DA', paragraphPrefixes: ['I.B.5', 'I.B.6'] }],
  },
  {
    id: 'artistique', title: 'Artistique', titleEn: 'Artistry (A)', part: 'I', icon: 'artistry',
    description: 'Idée directrice, expression, pas de danse, changements dynamiques, connexions, rythme, espace, continuité, tableau des fautes.',
    paragraphPrefixes: ['I.C.'],
    submodules: [{ id: 'a', title: 'Artistique', paragraphPrefixes: ['I.C.'] }],
  },
  {
    id: 'execution', title: 'Exécution', titleEn: 'Execution (E)', part: 'I', icon: 'execution',
    description: 'Fautes corporelles, fautes techniques par engin et pour tous les engins, cumul des pénalités.',
    paragraphPrefixes: ['I.D.'],
    submodules: [
      { id: 'principes', title: 'Principes et explications', paragraphPrefixes: ['I.D.1', 'I.D.2'] },
      { id: 'corps', title: 'Mouvements corporels', paragraphPrefixes: ['I.D.3'] },
      { id: 'engins', title: 'Technique par engin et tous engins', paragraphPrefixes: ['I.D.4', 'I.D.5'] },
    ],
  },
  {
    id: 'juniors', title: 'Annexe individuelle (juniors)', titleEn: 'Annex – Individual', part: 'I', icon: 'juniors',
    description: 'Programme des engins et programme technique des juniors individuelles (dont la corde).',
    paragraphPrefixes: ['I.E.'],
    submodules: [{ id: 'annexe', title: 'Annexe', paragraphPrefixes: ['I.E.'] }],
  },
  {
    id: 'ensembles', title: 'Ensembles', titleEn: 'Group exercises', part: 'G', icon: 'groups',
    description: 'Parcours distinct : généralités, difficultés (DB, DE, R, DC), artistique, exécution et annexe des ensembles.',
    paragraphPrefixes: ['G.'],
    submodules: [
      { id: 'generalites', title: 'Généralités (ensembles)', paragraphPrefixes: ['G.A.'] },
      { id: 'difficulte', title: 'Difficulté : DB, DE, R, DC', paragraphPrefixes: ['G.B.'] },
      { id: 'artistique', title: 'Artistique (ensembles)', paragraphPrefixes: ['G.C.'] },
      { id: 'execution', title: 'Exécution (ensembles)', paragraphPrefixes: ['G.D.'] },
      { id: 'annexe', title: 'Annexe (ensembles)', paragraphPrefixes: ['G.E.'] },
    ],
  },
];
