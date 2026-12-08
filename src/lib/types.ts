// Schéma des modules pédagogiques.
// Chaque module est un objet sérialisable en JSON (aucune fonction) : on peut
// l'exporter tel quel ou le charger depuis un fichier .json.

export type Language = "python" | "java";
export type Difficulty = "Facile" | "Moyen" | "Type Annale";

export interface CheatSheetTable {
  caption?: string;
  headers: string[];
  rows: string[][];
}

export interface QuizQuestion {
  /** Markdown (peut contenir du code pour les questions « prédire la sortie »). */
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Lesson {
  /**
   * Cours en Markdown (GFM + maths $...$).
   * Un bloc ```python-run ou ```java-run devient un mini-éditeur exécutable.
   */
  summaryMarkdown: string;
  cheatSheetTable: CheatSheetTable;
  /** Schéma mémoire / piège classique, en Markdown. */
  memoryNote: string;
  interactiveExampleCode: string;
  quickQuiz: QuizQuestion[];
}

export interface TestCase {
  /**
   * Python : expression évaluée dans l'espace de noms du code de l'élève.
   * Java : expression Java (ou bloc d'instructions se terminant par `return ...;`).
   */
  input: string;
  /**
   * Python : expression Python de la valeur attendue (comparée avec tolérance
   * sur les flottants). Java : représentation texte attendue (voir Fmt.show).
   * Préfixe « raises X » (Python) / « throws X » (Java) pour une exception attendue.
   */
  expectedOutput: string;
  isHidden: boolean;
  /** Libellé optionnel affiché à la place de l'entrée. */
  label?: string;
}

export interface PaperQuestion {
  question: string;
  /** Réponse de référence (affichée dans la correction). */
  answer: string;
  /** Réponses acceptées (comparaison sans espaces ni casse). Défaut : [answer]. */
  accepted?: string[];
}

export interface PaperStep {
  explanation: string;
  /** État de la mémoire à cette étape (texte monospace). */
  memory?: string;
}

export interface PaperTask {
  kind: "trace" | "debug";
  /** Consigne en Markdown. */
  prompt: string;
  /** Code à tracer ou à déboguer (lecture seule). */
  code: string;
  questions: PaperQuestion[];
  steps: PaperStep[];
}

export interface Exercise {
  id: string;
  title: string;
  difficulty: Difficulty;
  isPaperModeAvailable: boolean;
  descriptionMarkdown: string;
  /** Contraintes (complexité, bornes) — Markdown court par ligne. */
  constraints: string[];
  hints: string[];
  starterCode: string;
  solutionCode: string;
  testCases: TestCase[];
  /** Exercices de traçage / débogage pour le Mode Papier. */
  paperTasks?: PaperTask[];
  /** Python : fichiers créés dans le système de fichiers avant chaque test. */
  setupFiles?: Record<string, string>;
  /** Thèmes pour les filtres du tableau de bord. */
  tags?: string[];
}

export interface Module {
  id: string;
  language: Language;
  chapterNumber: number;
  title: string;
  /** Une phrase d'accroche pour le tableau de bord. */
  tagline: string;
  lesson: Lesson;
  exercises: Exercise[];
}

// ---- Résultats d'exécution ----

export interface TestResult {
  index: number;
  hidden: boolean;
  passed: boolean;
  input: string;
  expected: string;
  got: string | null;
  error: string | null;
  stdout: string;
  timeMs: number;
  /** Python seulement : appels de fonctions de l'élève et lignes exécutées. */
  calls?: number;
  lines?: number;
}

export interface RunOutput {
  ok: boolean;
  stdout: string;
  stderr: string;
  /** Erreur de compilation / exécution globale. */
  error: string | null;
  timeMs: number;
  calls?: number;
  lines?: number;
}

export interface TestRunOutput {
  /** Erreur empêchant tous les tests (compilation, syntaxe…). */
  fatal: string | null;
  results: TestResult[];
  totalMs: number;
  /** Panne de l'environnement (runner indisponible) : ne compte pas comme une tentative. */
  infra?: boolean;
}
