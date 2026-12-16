"use client";

import type { RunOutput, TestCase, TestRunOutput, TraceOutput } from "../types";

// Client du Web Worker Pyodide (public/py/worker.js).
// Un seul worker partagé ; s'il dépasse le délai, on le tue et on en recrée un.

const TIMEOUT_MS = 15_000;
const FIRST_LOAD_TIMEOUT_MS = 90_000;

type Pending = {
  resolve: (v: unknown) => void;
  reject: (e: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

/** Panne de l'environnement (chargement de Pyodide), pas une erreur du code de l'élève. */
export class InfraError extends Error {}

let worker: Worker | null = null;
let loaded = false;
let seq = 0;
const pending = new Map<number, Pending>();
const listeners = new Set<(state: PyState) => void>();

export type PyState = "idle" | "loading" | "ready" | "running";
let state: PyState = "idle";

function setState(s: PyState) {
  state = s;
  listeners.forEach((l) => l(s));
}

export function onPyState(listener: (s: PyState) => void) {
  listeners.add(listener);
  listener(state);
  return () => {
    listeners.delete(listener);
  };
}

function getWorker() {
  if (worker) return worker;
  worker = new Worker("/py/worker.js", { type: "module" });
  worker.onmessage = (e: MessageEvent) => {
    const { id, ok, result, error, infra } = e.data;
    const p = pending.get(id);
    if (!p) return;
    clearTimeout(p.timer);
    pending.delete(id);
    if (infra) {
      if (pending.size === 0) setState("idle");
      p.reject(new InfraError(error));
      return;
    }
    loaded = true;
    if (pending.size === 0) setState("ready");
    if (ok) p.resolve(result);
    else p.reject(new Error(error));
  };
  return worker;
}

function resetWorker(reason: string) {
  worker?.terminate();
  worker = null;
  loaded = false;
  pending.forEach((p) => {
    clearTimeout(p.timer);
    p.reject(new Error(reason));
  });
  pending.clear();
  setState("idle");
}

function call<T>(message: Record<string, unknown>): Promise<T> {
  const w = getWorker();
  const id = ++seq;
  setState(loaded ? "running" : "loading");
  return new Promise<T>((resolve, reject) => {
    const timeout = loaded ? TIMEOUT_MS : FIRST_LOAD_TIMEOUT_MS;
    const timer = setTimeout(() => {
      resetWorker(
        `Délai de ${timeout / 1000} s dépassé : exécution interrompue (boucle infinie ?). L'interpréteur a été redémarré.`,
      );
    }, timeout);
    pending.set(id, { resolve: resolve as (v: unknown) => void, reject, timer });
    w.postMessage({ id, ...message });
  });
}

export function warmupPython() {
  if (!loaded && pending.size === 0) call({ type: "warmup" }).catch(() => {});
}

export async function runPython(code: string, files?: Record<string, string>): Promise<RunOutput> {
  try {
    return await call<RunOutput>({ type: "run", code, files });
  } catch (e) {
    return { ok: false, stdout: "", stderr: "", error: (e as Error).message, timeMs: 0 };
  }
}

export async function testPython(
  code: string,
  tests: TestCase[],
  files?: Record<string, string>,
): Promise<TestRunOutput> {
  try {
    return await call<TestRunOutput>({ type: "test", code, tests, files });
  } catch (e) {
    return { fatal: (e as Error).message, results: [], totalMs: 0, infra: e instanceof InfraError };
  }
}

export async function tracePython(code: string, test?: TestCase, files?: Record<string, string>): Promise<TraceOutput> {
  try {
    return await call<TraceOutput>({ type: "trace", code, test, files });
  } catch (e) {
    return { steps: [], error: (e as Error).message, stopped: false };
  }
}
