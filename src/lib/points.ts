// Barème, partagé par le serveur (qui attribue) et l'interface (qui affiche).

import type { TestRunOutput } from "./types.ts";

export const SCALE = [5, 3, 1] as const;

/** Points d'une réussite après `failures` soumissions ratées. */
export function pointsFor(failures: number, solutionSeen: boolean): number {
  return solutionSeen ? 0 : SCALE[Math.min(failures, SCALE.length - 1)];
}

/** Un code qui ne se lance pas (syntaxe, compilation) ou une panne n'est pas un essai raté. */
export const isCounted = (o: TestRunOutput) => !o.infra && (o.results.length > 0 || !!o.fatal?.startsWith("Délai"));

export const isPassed = (o: TestRunOutput, tests: number) => !o.fatal && o.results.length === tests && o.results.every((r) => r.passed);

export interface ExerciseScore {
  failures: number;
  solutionSeen: boolean;
  /** null : pas encore réussi. */
  points: number | null;
}

export interface Account {
  pseudo: string;
  points: number;
  solved: number;
  rank: number | null;
  players: number;
  exercises: Record<string, ExerciseScore>;
}

export interface Award {
  /** Points gagnés par cette soumission. */
  gained: number;
  /** Réussi dès la première soumission. */
  first: boolean;
  already: boolean;
  solutionSeen: boolean;
  total: number;
  rank: number | null;
  previousRank: number | null;
  /** Points en jeu au prochain essai (après un échec). */
  next: number;
}
