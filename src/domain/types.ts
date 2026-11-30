/**
 * Typed data model of RG Judge Academy.
 * Separation of concerns (see CLAUDE.md):
 *  - OfficialParagraph / DbElement  : regulatory source data, extracted from the FIG PDF (source of truth)
 *  - Rule                           : curated, structured rule (FR) linked to official paragraphs
 *  - Lesson / Question              : pedagogy, always linked to rule ids
 *  - progress types                 : user data (IndexedDB)
 */
export type Part = 'I' | 'G'; // Individual / Group
export type Chapter = 'A' | 'B' | 'C' | 'D' | 'E';

/** Verification status of a piece of content (coverage matrix vocabulary). */
export type VerifStatus = 'untreated' | 'extracted' | 'content' | 'verified' | 'needs_review';

/** Origin of a statement: official rule text, pedagogical explanation, or fictional training example. */
export type Origin = 'official' | 'pedagogical' | 'fictional';

export interface CodeMeta {
  id: string;
  title: string;
  edition: string;
  validFrom?: string;
  errataDate: string;
  publication: string;
  pageCount: number;
  part1Pages: [number, number];
  part2Pages: [number, number];
  pdfFileName: string;
  contentVersion: string;
  generatedAt: string;
}

export interface OfficialParagraph {
  id: string; // e.g. "I.A.2.3"  (part.chapter.number)
  part: Part;
  chapter: Chapter;
  num: string; // "2.3"
  page: number; // PDF page == printed page in this edition
  depth: number;
  title: string | null;
  /** Normalised first characters, used to find the paragraph in the user's own PDF. The official text itself is not shipped. */
  anchor: string;
  status: VerifStatus;
}

export type DbGroup = 'jump' | 'balance' | 'rotation';

export interface DbElement {
  code: string; // "1.2105"
  group: DbGroup;
  part: Part;
  page: number;
  row: number;
  rowTextEn: string; // official row description
  rowFr?: string; // French paraphrase of the row
  value: number; // points, from the column of the official table
  cellBbox: [number, number, number, number]; // PDF points, top-left origin, for rendering the official figure
  variantFr?: string; // pedagogical description of the specific drawing in the cell
  explFr?: string;
  /** rotations only: value of extra turns (#12.2.5 to #12.2.8); add 0 = no extra value, null = to be checked */
  turns?: { add: number | null; deg: 180 | 360; ref: string }; // pedagogical explanation of what distinguishes this code (Léa's review)
  variantConfidence?: 'high' | 'medium' | 'low';
  status: VerifStatus;
  flags?: string[];
}

export type JudgeRole = 'DB' | 'DA' | 'A' | 'E' | 'Time' | 'Line' | 'Responsible';

export interface Penalty {
  amount: number; // points
  judge: JudgeRole;
  per?: string; // "each time", "each second"...
}

export interface Rule {
  id: string; // "F-TIME-01"
  module: string;
  submodule: string;
  part: Part | 'both';
  title: string; // FR
  titleEn?: string;
  paragraphIds: string[]; // official anchors
  summary: string; // FR, short, faithful
  explanation?: string; // FR, pedagogical (Origin = pedagogical)
  value?: number;
  penalty?: Penalty;
  conditions?: string[];
  exceptions?: string[];
  valid?: string[];
  invalid?: string[];
  related?: string[];
  complexity: 1 | 2 | 3 | 4 | 5;
  status: VerifStatus;
  reviewNote?: string;
  tags?: string[];
}

export interface ModuleDef {
  id: string;
  title: string;
  titleEn: string;
  part: Part | 'both';
  icon: string;
  description: string;
  paragraphPrefixes: string[]; // official sections covered by this module
  /** Chapters of the module, shown in this order. `catalogue`: chapter listing every element of a DB table with Léa's pictograms. */
  submodules: { id: string; title: string; paragraphPrefixes: string[]; catalogue?: 'jump' | 'balance' | 'rotation' }[];
}

export type Level = 1 | 2 | 3 | 4 | 5;
export type Skill = 'theory' | 'visual' | 'calc' | 'situation';

export type LessonBlock =
  | { kind: 'objective'; text: string }
  | { kind: 'text'; text: string; origin?: Origin }
  | { kind: 'analogy'; text: string }
  | { kind: 'official'; paragraphId: string; note?: string }
  | { kind: 'example'; good: boolean; text: string; visual?: VisualSpec }
  | { kind: 'mistakes'; items: string[] }
  | { kind: 'exceptions'; items: string[] }
  | { kind: 'table'; headers: string[]; rows: string[][]; caption?: string }
  | { kind: 'tree'; root: DecisionNode; caption?: string }
  | { kind: 'visual'; spec: VisualSpec; caption?: string }
  | { kind: 'figure'; code?: string; page: number; bbox?: [number, number, number, number]; caption: string }
  | { kind: 'quiz'; questionIds: string[] }
  | { kind: 'catalogue'; group: 'jump' | 'balance' | 'rotation' }
  | { kind: 'picto'; codes: string[]; caption?: string }
  | { kind: 'faults'; caption?: string; items: { fault: string; title: string; ded: string; note?: string }[] }
  | { kind: 'summary'; items: string[] };

export interface DecisionNode {
  q?: string; // question at this node
  yes?: DecisionNode;
  no?: DecisionNode;
  result?: string; // leaf
  tone?: 'ok' | 'warn' | 'bad';
}

export interface Lesson {
  id: string;
  module: string;
  submodule: string;
  level: Level;
  title: string;
  minutes: number;
  ruleIds: string[];
  blocks: LessonBlock[];
}

/** Parametric SVG illustration (original, non official). */
export type VisualSpec =
  | { type: 'pose'; pose: string; params?: Record<string, number>; annotate?: string[]; label?: string }
  | { type: 'floor'; marks: { x: number; y: number; kind: 'ok' | 'out' | 'line' }[] }
  | { type: 'scorecard'; d: number; a: number; e: number; pen: number }
  /** Léa's drawing of a DB (code) or a fault variant made from her drawing (public/pictos/fautes/<fault>.png) */
  | { type: 'picto'; code?: string; fault?: string; label?: string };

export type QuestionType =
  | 'single'
  | 'multi'
  | 'truefalse'
  | 'numeric'
  | 'text'
  | 'cloze'
  | 'match'
  | 'order';

export interface Choice {
  id: string;
  text: string;
  why?: string; // why this distractor is wrong / right
}

export interface Question {
  id: string;
  type: QuestionType;
  module: string;
  submodule: string;
  level: Level;
  skill: Skill;
  ruleIds: string[];
  prompt: string;
  visual?: VisualSpec;
  figure?: { code?: string; page: number; bbox?: [number, number, number, number] };
  choices?: Choice[];
  answer: string[]; // choice ids, or accepted texts/numbers, or ordered ids
  pairs?: { left: string; right: string }[]; // for match
  tolerance?: number; // numeric
  explanation: string;
  origin: Origin;
  generated?: boolean;
}

export interface Flashcard {
  id: string;
  module: string;
  submodule: string;
  level: Level;
  kind: 'definition' | 'value' | 'figure' | 'penalty' | 'rule' | 'compare' | 'situation' | 'custom';
  front: string;
  back: string;
  explanation?: string;
  exceptions?: string[];
  ruleIds: string[];
  figure?: { code?: string; page: number; bbox?: [number, number, number, number] };
  visual?: VisualSpec;
  apparatus?: string;
}

export interface ContentBundle {
  meta: CodeMeta;
  modules: ModuleDef[];
  rules: Rule[];
  paragraphs: OfficialParagraph[];
  db: DbElement[];
  lessons: Lesson[];
  questions: Question[];
  flashcards: Flashcard[];
  glossary: { term: string; en: string; fr: string; ref?: string }[];
  scenarios: Scenario[];
  daBases?: { apparatus: string; name: string; en: string; value: number; page: number; pid: string }[];
}

/** Judging simulation scenario (fictional routine; values computed by the engine from official data). */
export interface ScenarioElement {
  id: string;
  label: string; // what the judge "sees"
  visual?: VisualSpec;
  dbCode?: string;
  deviations?: { segment: string; degrees: number }[];
  apparatusElementValid?: boolean;
  repeatedApparatusElement?: boolean;
  lossOfBalance?: 'none' | 'support' | 'fall';
  apparatusLost?: boolean;
  outsideStart?: boolean;
  afterMusic?: boolean;
  landingOnKnee?: boolean;
  extraEFaults?: { label: string; amount: number }[];
}

export interface Scenario {
  id: string;
  level: 'simple' | 'intermediate' | 'advanced';
  title: string;
  intro: string;
  roles: JudgeRole[];
  elements: ScenarioElement[];
  durationSec?: number;
  lineFaults?: number;
  ruleIds: string[];
}
