"use client";

import { useSyncExternalStore } from "react";

// Progression locale (localStorage) + répétition espacée façon Leitner :
// une soumission réussie fait monter l'exercice d'une « boîte » et repousse la
// prochaine révision (1, 2, 4, 8, 16, 32 jours) ; un échec le renvoie en boîte 0.

export type Status = "non-vu" | "a-revoir" | "maitrise";

export const STATUS_LABEL: Record<Status, string> = {
  "non-vu": "Non vu",
  "a-revoir": "À revoir",
  maitrise: "Maîtrisé",
};

export interface ExerciseProgress {
  status: Status;
  box: number;
  nextReview?: string; // AAAA-MM-JJ
  attempts: number;
  lastAttempt?: string;
  code?: string;
  notes?: string;
  hintsShown?: number;
  paperScore?: { correct: number; total: number; date: string };
}

export interface QuizProgress {
  score: number;
  total: number;
  date: string;
}

export interface ProgressState {
  version: 1;
  exercises: Record<string, ExerciseProgress>;
  quizzes: Record<string, QuizProgress>;
}

const KEY = "reviscode:progress:v1";
const INTERVALS = [1, 2, 4, 8, 16, 32];
const EMPTY: ProgressState = { version: 1, exercises: {}, quizzes: {} };

export const exerciseKey = (moduleId: string, exerciseId: string) => `${moduleId}/${exerciseId}`;

export function today(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

let state: ProgressState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = sanitize(JSON.parse(raw));
  } catch {
    state = EMPTY;
  }
}

function sanitize(data: unknown): ProgressState {
  const d = data as Partial<ProgressState>;
  if (!d || typeof d !== "object" || d.version !== 1) throw new Error("Format de sauvegarde inconnu");
  return { version: 1, exercises: { ...(d.exercises ?? {}) }, quizzes: { ...(d.quizzes ?? {}) } };
}

function commit(next: ProgressState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* quota plein : on garde l'état en mémoire */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  load();
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      loaded = false;
      load();
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  load();
  return state;
}

export function useProgress(): ProgressState {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

export function getExercise(s: ProgressState, key: string): ExerciseProgress {
  return s.exercises[key] ?? { status: "non-vu", box: 0, attempts: 0 };
}

export function patchExercise(key: string, patch: Partial<ExerciseProgress>) {
  load();
  const current = getExercise(state, key);
  commit({ ...state, exercises: { ...state.exercises, [key]: { ...current, ...patch } } });
}

/** Résultat d'une soumission complète (tous les tests). */
export function recordSubmission(key: string, passed: boolean) {
  load();
  const cur = getExercise(state, key);
  const box = passed ? Math.min(cur.box + 1, INTERVALS.length - 1) : 0;
  patchExercise(key, {
    status: passed ? "maitrise" : "a-revoir",
    box,
    attempts: cur.attempts + 1,
    lastAttempt: today(),
    nextReview: today(passed ? INTERVALS[cur.box] : 1),
  });
}

/** Statut forcé à la main (ex. « À revoir » après un oubli). */
export function setStatus(key: string, status: Status) {
  patchExercise(key, {
    status,
    box: status === "maitrise" ? 1 : 0,
    nextReview: status === "non-vu" ? undefined : today(status === "maitrise" ? 2 : 0),
  });
}

export function recordQuiz(moduleId: string, score: number, total: number) {
  load();
  commit({ ...state, quizzes: { ...state.quizzes, [moduleId]: { score, total, date: today() } } });
}

export function isDue(p: ExerciseProgress): boolean {
  return p.status !== "non-vu" && !!p.nextReview && p.nextReview <= today();
}

export function exportProgress(): string {
  load();
  return JSON.stringify({ ...state, exportedAt: new Date().toISOString() }, null, 2);
}

export function importProgress(json: string) {
  const next = sanitize(JSON.parse(json));
  commit(next);
}

export function resetProgress() {
  commit({ version: 1, exercises: {}, quizzes: {} });
}

/** Lecture ponctuelle (hors rendu), ex. pour initialiser l'éditeur. */
export function readExercise(key: string): ExerciseProgress {
  load();
  return getExercise(state, key);
}

// ---- Préférence Mode Papier (globale) ----
const PAPER_KEY = "reviscode:paper";
const paperListeners = new Set<() => void>();

export function usePaperMode(): [boolean, (v: boolean) => void] {
  const value = useSyncExternalStore(
    (l) => {
      paperListeners.add(l);
      return () => paperListeners.delete(l);
    },
    () => localStorage.getItem(PAPER_KEY) === "1",
    () => false,
  );
  const set = (v: boolean) => {
    localStorage.setItem(PAPER_KEY, v ? "1" : "0");
    paperListeners.forEach((l) => l());
  };
  return [value, set];
}
