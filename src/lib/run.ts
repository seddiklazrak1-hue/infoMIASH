"use client";

import type { Language, RunOutput, TestCase, TestRunOutput } from "./types";
import { runPython, testPython } from "./runners/python";

// Point d'entrée unique pour exécuter du code, quel que soit le langage.

async function postJava<T>(body: object): Promise<T> {
  const res = await fetch("/api/java", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Serveur Java : ${res.status} ${await res.text()}`);
  return res.json();
}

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
