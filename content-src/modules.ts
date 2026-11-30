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
    description: 'Ce qu’est une DB et comment elle est validée, puis, pour chaque groupe (sauts, équilibres, pirouettes) : les principes de base et tous les éléments du Code avec leur valeur. Les R font aussi partie de la Difficulté corporelle (#1.4).',
    paragraphPrefixes: ['I.B.2', 'I.B.4', 'I.B.8', 'I.B.9', 'I.B.10', 'I.B.11', 'I.B.12', 'I.B.13', 'I.E.4', 'I.E.6'],
    submodules: [
      { id: 'base', title: 'Base d’une DB', paragraphPrefixes: ['I.B.2.1', 'I.B.2.2', 'I.B.2.3', 'I.B.2.4', 'I.B.2.6', 'I.E.4'] },
      { id: 'execution', title: 'Exécution de la DB : forme, écarts et validité', paragraphPrefixes: ['I.B.2.5'] },
      { id: 'sauts-principes', title: 'Sauts : principes de base', paragraphPrefixes: ['I.B.8'] },
      { id: 'sauts', title: 'Sauts : tous les sauts du Code et leur valeur', paragraphPrefixes: ['I.B.9'], catalogue: 'jump' },
      { id: 'sauts-execution', title: 'Sauts : exécution et déductions', paragraphPrefixes: ['I.D.3.1'] },
      { id: 'equilibres-principes', title: 'Équilibres : principes de base', paragraphPrefixes: ['I.B.10'] },
      { id: 'equilibres', title: 'Équilibres : tous les équilibres du Code et leur valeur', paragraphPrefixes: ['I.B.11'], catalogue: 'balance' },
      { id: 'pirouettes-principes', title: 'Pirouettes : principes de base', paragraphPrefixes: ['I.B.12'] },
      { id: 'rotations', title: 'Pirouettes : toutes les pirouettes du Code et leur valeur', paragraphPrefixes: ['I.B.13'], catalogue: 'rotation' },
      { id: 'r', title: 'Éléments dynamiques avec rotation (R)', paragraphPrefixes: ['I.B.4', 'I.E.6'] },
    ],
  },
  {
    id: 'da', title: 'Difficultés d’engin', titleEn: 'Difficulty of Apparatus (DA)', part: 'I', icon: 'da',
    description: 'Ce qu’est une DA et comment elle est validée, puis, pour chaque engin : les principes de base (groupes techniques propres à l’engin) et toutes les bases de DA avec leur valeur.',
    paragraphPrefixes: ['I.B.3', 'I.B.5', 'I.B.6', 'I.E.5', 'I.E.7'],
    submodules: [
      { id: 'bases', title: 'Base d’une DA', paragraphPrefixes: ['I.B.5.1', 'I.B.5.2', 'I.B.5.3', 'I.B.5.4', 'I.B.6'] },
      { id: 'execution', title: 'Exécution de la DA : validité et répétitions', paragraphPrefixes: ['I.B.5.5', 'I.B.5.6', 'I.B.5.7', 'I.B.3.2', 'I.B.3.4', 'I.B.3.5', 'I.B.3.6'] },
      { id: 'cerceau-principes', title: 'Cerceau : principes de base', paragraphPrefixes: ['I.B.3.3.1'] },
      { id: 'cerceau', title: 'Cerceau : toutes les DA et leur valeur', paragraphPrefixes: ['I.B.5.8'] },
      { id: 'ballon-principes', title: 'Ballon : principes de base', paragraphPrefixes: ['I.B.3.3.2'] },
      { id: 'ballon', title: 'Ballon : toutes les DA et leur valeur', paragraphPrefixes: ['I.B.5.9'] },
      { id: 'massues-principes', title: 'Massues : principes de base', paragraphPrefixes: ['I.B.3.3.3'] },
      { id: 'massues', title: 'Massues : toutes les DA et leur valeur', paragraphPrefixes: ['I.B.5.10'] },
      { id: 'ruban-principes', title: 'Ruban : principes de base', paragraphPrefixes: ['I.B.3.3.4'] },
      { id: 'ruban', title: 'Ruban : toutes les DA et leur valeur', paragraphPrefixes: ['I.B.5.11'] },
      { id: 'corde-principes', title: 'Corde (juniors) : principes de base', paragraphPrefixes: ['I.E.5'] },
      { id: 'corde', title: 'Corde (juniors) : toutes les DA et leur valeur', paragraphPrefixes: ['I.E.7'] },
    ],
  },
  {
    id: 'artistique', title: 'Artistique', titleEn: 'Artistry (A)', part: 'I', icon: 'artistry',
    description: 'Ce que regardent les juges A et comment la note se calcule, puis chaque composante et comment obtenir une bonne note : idée directrice, expression, pas de danse, changements dynamiques, connexions, rythme, espace.',
    paragraphPrefixes: ['I.C.'],
    submodules: [
      { id: 'base', title: 'Base de la note A : ce que jugent les juges', paragraphPrefixes: ['I.C.1', 'I.C.2'] },
      { id: 'composantes', title: 'Les composantes et comment obtenir une bonne note', paragraphPrefixes: ['I.C.'] },
    ],
  },
  {
    id: 'execution', title: 'Exécution', titleEn: 'Execution (E)', part: 'I', icon: 'execution',
    description: 'Comment se calcule la note E, puis les fautes : fautes corporelles générales, fautes dans les DB (sauts, équilibres, pirouettes) et fautes d’engin.',
    paragraphPrefixes: ['I.D.', 'I.E.9'],
    submodules: [
      { id: 'principes', title: 'Base de la note E : petites, moyennes, grandes fautes', paragraphPrefixes: ['I.D.1', 'I.D.2'] },
      { id: 'corps', title: 'Fautes corporelles générales', paragraphPrefixes: ['I.D.3'] },
      { id: 'db', title: 'Fautes dans les DB : sauts, équilibres, pirouettes', paragraphPrefixes: ['I.D.3.1'] },
      { id: 'engins', title: 'Fautes d’engin : par engin et tous engins', paragraphPrefixes: ['I.D.4', 'I.D.5', 'I.E.9'] },
    ],
  },
  groupModule,
];
