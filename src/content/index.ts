import type { Exercise, Language, Module } from "../lib/types.ts";
import p1 from "./python/p1-mutabilite.ts";
import p2 from "./python/p2-ensembles-dicts.ts";
import p3 from "./python/p3-matrices.ts";
import p4 from "./python/p4-recursivite.ts";
import p5 from "./python/p5-fichiers-graphes.ts";
import j1 from "./java/j1-bases.ts";
import j2 from "./java/j2-classes.ts";
import j3 from "./java/j3-controle-tableaux.ts";
import j4 from "./java/j4-chaines-collections.ts";
import j5 from "./java/j5-heritage-associations.ts";
import j6 from "./java/j6-synthese.ts";

export const modules: Module[] = [p1, p2, p3, p4, p5, j1, j2, j3, j4, j5, j6];

export const PARCOURS: Record<Language, { title: string; subtitle: string }> = {
  python: {
    title: "Parcours A · Structures de données & algorithmique en Python",
    subtitle: "L2 MIASHS — Informatique S3 (TD2 → TD6)",
  },
  java: {
    title: "Parcours B · Programmation orientée objet en Java",
    subtitle: "L2 MIASHS — POO Niveau 1 (TD 1 → TD 8) + défis type annales",
  },
};

export function getModule(id: string): Module | undefined {
  return modules.find((m) => m.id === id);
}

export function modulesOf(lang: Language): Module[] {
  return modules.filter((m) => m.language === lang).sort((a, b) => a.chapterNumber - b.chapterNumber);
}

export function getExercise(moduleId: string, exerciseId: string): { module: Module; exercise: Exercise } | undefined {
  const mod = getModule(moduleId);
  const exercise = mod?.exercises.find((e) => e.id === exerciseId);
  return mod && exercise ? { module: mod, exercise } : undefined;
}

export interface ExerciseRef {
  module: Module;
  exercise: Exercise;
}

export function allExercises(): ExerciseRef[] {
  return modules.flatMap((mod) => mod.exercises.map((exercise) => ({ module: mod, exercise })));
}
