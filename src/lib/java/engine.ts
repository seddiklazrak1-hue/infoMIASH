// Moteur d'exécution Java côté serveur.
//  - "local"  : javac/java du JDK installé, dans un dossier temporaire, avec timeout.
//               Pratique en développement, mais NON isolé : à n'utiliser que sur
//               sa propre machine (le serveur de dev écoute sur 127.0.0.1).
//  - "piston" : API Piston (auto-hébergée ou avec clé) via PISTON_URL / PISTON_TOKEN.
// Choix via JAVA_RUNNER (défaut : local en développement, désactivé en production).

import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { RunOutput, TestCase, TestRunOutput } from "../types.ts";
import { buildRunner, findMainClass, parseRunnerOutput, userSources, type JavaSource } from "./harness.ts";

const COMPILE_TIMEOUT = 20_000;
const RUN_TIMEOUT = 10_000;
const MAX_OUT = 200_000;

export type JavaMode = "local" | "piston" | "disabled";

export function javaMode(): JavaMode {
  const m = process.env.JAVA_RUNNER;
  if (m === "local" || m === "piston" || m === "disabled") return m;
  return process.env.NODE_ENV === "production" ? "disabled" : "local";
}

interface Proc {
  code: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
  ms: number;
}

function exec(cmd: string, args: string[], cwd: string, timeout: number, stdin = ""): Promise<Proc> {
  return new Promise((resolve) => {
    const start = performance.now();
    const env = { ...process.env };
    delete env.JAVA_TOOL_OPTIONS;
    delete env._JAVA_OPTIONS;
    const child = spawn(cmd, args, { cwd, env });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeout);
    child.stdout.on("data", (d) => {
      if (stdout.length < MAX_OUT) stdout += d;
    });
    child.stderr.on("data", (d) => {
      if (stderr.length < MAX_OUT) stderr += d;
    });
    child.on("error", (e) => {
      stderr += String(e);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr, timedOut, ms: performance.now() - start });
    });
    child.stdin.end(stdin);
  });
}

function cleanCompileErrors(stderr: string): string {
  return stderr
    .split("\n")
    .filter((l) => !l.startsWith("Picked up JAVA_TOOL_OPTIONS"))
    .join("\n")
    .trim();
}

// ---------- Local ----------

async function withDir<T>(fn: (dir: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(path.join(tmpdir(), "reviscode-"));
  try {
    return await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function compileLocal(dir: string, files: JavaSource[]): Promise<string | null> {
  await mkdir(path.join(dir, "out"));
  for (const f of files) await writeFile(path.join(dir, f.name), f.content, "utf8");
  const res = await exec(
    "javac",
    ["-encoding", "UTF-8", "-nowarn", "-d", "out", ...files.map((f) => f.name)],
    dir,
    COMPILE_TIMEOUT,
  );
  if (res.timedOut) return "Compilation trop longue (délai dépassé).";
  if (res.code !== 0) return cleanCompileErrors(res.stderr) || "Erreur de compilation.";
  return null;
}

function runLocal(dir: string, mainClass: string, stdin: string) {
  return exec("java", ["-Xss8m", "-Xmx256m", "-XX:+UseSerialGC", "-cp", "out", mainClass], dir, RUN_TIMEOUT, stdin);
}

// ---------- Piston ----------

async function piston(files: JavaSource[], stdin: string): Promise<Proc & { compileError: string | null }> {
  const url = (process.env.PISTON_URL ?? "https://emkc.org/api/v2/piston").replace(/\/$/, "");
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (process.env.PISTON_TOKEN) headers.authorization = process.env.PISTON_TOKEN;
  const start = performance.now();
  // Piston exécute la classe principale du premier fichier : on le place en tête.
  const res = await fetch(`${url}/execute`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      language: "java",
      version: process.env.PISTON_JAVA_VERSION ?? "*",
      files: files.map((f) => ({ name: f.name, content: f.content })),
      stdin,
      run_timeout: RUN_TIMEOUT,
      compile_timeout: COMPILE_TIMEOUT,
    }),
  });
  if (!res.ok) throw new Error(`Piston a répondu ${res.status} : ${await res.text()}`);
  const data = await res.json();
  const ms = performance.now() - start;
  if (data.compile && data.compile.code !== 0) {
    return { code: 1, stdout: "", stderr: "", timedOut: false, ms, compileError: data.compile.stderr || data.compile.output };
  }
  return {
    code: data.run.code,
    stdout: data.run.stdout ?? "",
    stderr: data.run.stderr ?? "",
    timedOut: data.run.signal === "SIGKILL",
    ms,
    compileError: null,
  };
}

// ---------- API publique ----------

function disabledError() {
  return "Exécution Java désactivée. Lancez l'app en local (npm run dev) ou configurez JAVA_RUNNER=piston + PISTON_URL.";
}

export async function runJava(code: string, stdin = ""): Promise<RunOutput> {
  const mode = javaMode();
  if (mode === "disabled") return { ok: false, stdout: "", stderr: "", error: disabledError(), timeMs: 0 };
  const { files, error } = userSources(code);
  if (error) return { ok: false, stdout: "", stderr: "", error, timeMs: 0 };
  const main = findMainClass(code);
  if (!main) {
    return {
      ok: false,
      stdout: "",
      stderr: "",
      error: "Aucune méthode `public static void main(String[] args)` trouvée.",
      timeMs: 0,
    };
  }

  if (mode === "piston") {
    try {
      const r = await piston(files, stdin);
      if (r.compileError) return { ok: false, stdout: "", stderr: "", error: r.compileError, timeMs: 0 };
      return runResult(r);
    } catch (e) {
      return { ok: false, stdout: "", stderr: "", error: (e as Error).message, timeMs: 0 };
    }
  }

  return withDir(async (dir) => {
    const ce = await compileLocal(dir, files);
    if (ce) return { ok: false, stdout: "", stderr: "", error: ce, timeMs: 0 };
    return runResult(await runLocal(dir, main, stdin));
  });
}

function runResult(r: Proc): RunOutput {
  let error: string | null = null;
  if (r.timedOut) error = `Délai de ${RUN_TIMEOUT / 1000} s dépassé (boucle infinie ?).`;
  else if (r.code !== 0) error = r.stderr.trim() || `Le programme s'est terminé avec le code ${r.code}.`;
  return {
    ok: error === null,
    stdout: r.stdout,
    stderr: r.code === 0 ? r.stderr : "",
    error,
    timeMs: Math.round(r.ms),
  };
}

export async function testJava(code: string, tests: TestCase[]): Promise<TestRunOutput> {
  const mode = javaMode();
  if (mode === "disabled") return { fatal: disabledError(), results: [], totalMs: 0, infra: true };
  const { files, error } = userSources(code);
  if (error) return { fatal: error, results: [], totalMs: 0 };
  const all = [buildRunner(tests), ...files];

  let proc: Proc;
  if (mode === "piston") {
    try {
      const r = await piston(all, "");
      if (r.compileError) return { fatal: r.compileError, results: [], totalMs: 0 };
      proc = r;
    } catch (e) {
      return { fatal: (e as Error).message, results: [], totalMs: 0, infra: true };
    }
  } else {
    const out = await withDir(async (dir) => {
      const ce = await compileLocal(dir, all);
      if (ce) return ce;
      return runLocal(dir, "__Runner", "");
    });
    if (typeof out === "string") return { fatal: out, results: [], totalMs: 0 };
    proc = out;
  }

  const results = parseRunnerOutput(proc.stdout, tests);
  let fatal: string | null = null;
  if (proc.timedOut) fatal = `Délai de ${RUN_TIMEOUT / 1000} s dépassé (boucle infinie ?). Les tests suivants n'ont pas été exécutés.`;
  else if (proc.code !== 0 && proc.stderr.trim()) fatal = proc.stderr.trim();
  return { fatal, results, totalMs: Math.round(proc.ms) };
}
