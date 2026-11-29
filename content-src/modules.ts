import type { ModuleDef } from '../src/domain/types';
import { groupModule } from './groups';

/**
 * Sections organised for coaches (Léa, 2026-11-27): Fundamentals, DB, DA, Artistry, Execution.
 * Each section groups the relevant parts of the Code. Group exercises have their own section (content-src/groups.ts).
 */
export const modules: ModuleDef[] = [
  {
    id: 'fondamentaux', title: 'Fondamentaux', titleEn: 'Generalities', part: 'I', icon: 'fundamentals',
    description: 'L’essentiel pour une entraîneuse : comment se calcule la note et qui juge quoi, ce que sont les DB et les DA et combien en mettre, et les déductions hors D, A et E (tenue, engins, musique, discipline).',
    paragraphPrefixes: ['I.A.', 'I.B.1', 'I.B.7', 'I.E.1', 'I.E.2', 'I.E.3', 'I.E.8'],
    submodules: [
      { id: 'note', title: 'La note et les juges (temps, ligne, D, A, E)', paragraphPrefixes: ['I.A.1', 'I.A.2', 'I.A.3', 'I.A.4', 'I.A.5', 'I.A.6', 'I.A.7', 'I.A.8'] },
      { id: 'difficulte', title: 'DB, DA, R : définitions et nombre requis', paragraphPrefixes: ['I.B.1', 'I.B.7', 'I.E.1', 'I.E.2', 'I.E.3', 'I.E.8'] },
      { id: 'deductions', title: 'Tenue, engins, musique, discipline : les autres déductions', paragraphPrefixes: ['I.A.9', 'I.A.10', 'I.A.11', 'I.A.12', 'I.A.13', 'I.A.14'] },
    ],
  },
  {
    id: 'db', title: 'Difficultés corporelles', titleEn: 'Difficulty of Body (DB)', part: 'I', icon: 'db',
    description: 'Valeur de chaque DB, forme à réaliser, écarts (déviations) et leurs conséquences, lien avec l’engin. Sauts, équilibres, rotations et éléments dynamiques avec rotation (R).',
    paragraphPrefixes: ['I.B.2', 'I.B.4', 'I.B.8', 'I.B.9', 'I.B.10', 'I.B.11', 'I.B.12', 'I.B.13', 'I.E.4', 'I.E.6'],
    submodules: [
      { id: 'generalites', title: 'Exigences, valeur, forme et validité', paragraphPrefixes: ['I.B.2', 'I.E.4'] },
      { id: 'sauts', title: 'Sauts (Jumps/leaps)', paragraphPrefixes: ['I.B.8', 'I.B.9'] },
      { id: 'equilibres', title: 'Équilibres (Balances)', paragraphPrefixes: ['I.B.10', 'I.B.11'] },
      { id: 'rotations', title: 'Rotations', paragraphPrefixes: ['I.B.12', 'I.B.13'] },
      { id: 'r', title: 'Éléments dynamiques avec rotation (R)', paragraphPrefixes: ['I.B.4', 'I.E.6'] },
    ],
  },
  {
    id: 'da', title: 'Difficultés d’engin', titleEn: 'Difficulty of Apparatus (DA)', part: 'I', icon: 'da',
    description: 'Comment une DA se construit (base + critères), comment elle est comptée et validée, puis un module par engin avec ses bases, ses valeurs et ses groupes techniques.',
    paragraphPrefixes: ['I.B.3', 'I.B.5', 'I.B.6', 'I.E.5', 'I.E.7'],
    submodules: [
      { id: 'bases', title: 'Bases, critères, valeur et validité', paragraphPrefixes: ['I.B.5.1', 'I.B.5.2', 'I.B.5.3', 'I.B.5.4', 'I.B.5.5', 'I.B.5.6', 'I.B.5.7', 'I.B.6', 'I.B.3.1', 'I.B.3.2', 'I.B.3.4', 'I.B.3.5', 'I.B.3.6'] },
      { id: 'cerceau', title: 'Cerceau (Hoop)', paragraphPrefixes: ['I.B.5.8', 'I.B.3.3.1'] },
      { id: 'ballon', title: 'Ballon (Ball)', paragraphPrefixes: ['I.B.5.9', 'I.B.3.3.2'] },
      { id: 'massues', title: 'Massues (Clubs)', paragraphPrefixes: ['I.B.5.10', 'I.B.3.3.3'] },
      { id: 'ruban', title: 'Ruban (Ribbon)', paragraphPrefixes: ['I.B.5.11', 'I.B.3.3.4'] },
      { id: 'corde', title: 'Corde (Rope, juniors)', paragraphPrefixes: ['I.E.5', 'I.E.7'] },
    ],
  },
  {
    id: 'artistique', title: 'Artistique', titleEn: 'Artistry (A)', part: 'I', icon: 'artistry',
    description: 'Ce que regardent les juges A, comment la note se calcule, et ce qui fait une bonne note artistique : idée directrice, expression, pas de danse, changements dynamiques, connexions, rythme, espace, continuité.',
    paragraphPrefixes: ['I.C.'],
    submodules: [{ id: 'a', title: 'Composantes et fautes artistiques', paragraphPrefixes: ['I.C.'] }],
  },
  {
    id: 'execution', title: 'Exécution', titleEn: 'Execution (E)', part: 'I', icon: 'execution',
    description: 'Toutes les fautes d’exécution et leurs déductions : fautes corporelles, fautes techniques par engin et pour tous les engins, et le calcul de la note E.',
    paragraphPrefixes: ['I.D.', 'I.E.9'],
    submodules: [
      { id: 'principes', title: 'Principes et calcul de la note E', paragraphPrefixes: ['I.D.1', 'I.D.2'] },
      { id: 'corps', title: 'Fautes corporelles', paragraphPrefixes: ['I.D.3'] },
      { id: 'engins', title: 'Fautes techniques par engin et tous engins', paragraphPrefixes: ['I.D.4', 'I.D.5', 'I.E.9'] },
    ],
  },
  groupModule,
];
