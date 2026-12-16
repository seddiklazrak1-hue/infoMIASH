"use client";

import { api } from "./account";
import type { Language, RunOutput, TestCase, TestRunOutput, TraceOutput } from "./types";
import { runPython, testPython, tracePython } from "./runners/python";

// Point d'entrée unique pour exécuter du code, quel que soit le langage.

const postJava = <T,>(body: object) => api<T>("/api/java", body);

export async function runCode(lang: Language, code: string, files?: Record<string, string>): Promise<RunOutput> {
  if (lang === "python") return runPython(code, files);
  try {
    return await postJava<RunOutput>({ mode: "run", code });
  } catch (e) {
    return { ok: false, stdout: "", stderr: "", error: (e as Error).message, timeMs: 0 };
  }
}

export async function runTests(
  lang: Language,
  code: string,
  tests: TestCase[],
  files?: Record<string, string>,
): Promise<TestRunOutput> {
  if (lang === "python") return testPython(code, tests, files);
  try {
    return await postJava<TestRunOutput>({ mode: "test", code, tests });
  } catch (e) {
    return { fatal: (e as Error).message, results: [], totalMs: 0, infra: true };
  }
}

/** Enregistre l'exécution pas à pas : le programme entier, ou un seul test. */
export async function traceCode(lang: Language, code: string, test?: TestCase, files?: Record<string, string>): Promise<TraceOutput> {
  if (lang === "python") return tracePython(code, test, files);
  try {
    return await postJava<TraceOutput>({ mode: "trace", code, test });
  } catch (e) {
    return { steps: [], error: (e as Error).message, stopped: false };
  }
}
