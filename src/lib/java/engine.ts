// Moteur d'exécution Java côté serveur.
//  - "local"  : javac/java du JDK installé. Isolé seulement dans le conteneur « runner »
//               (voir ../server/process.ts) ; ailleurs, à réserver à sa propre machine.
//  - "piston" : API Piston (auto-hébergée ou avec clé) via PISTON_URL / PISTON_TOKEN.
// Choix via JAVA_RUNNER (défaut : local en développement, désactivé en production).

import { createHash, randomUUID } from "node:crypto";
import { access, chmod, chown, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { exec, type Job, type Proc, withJob } from "../server/process.ts";
import type { RunOutput, TestCase, TestRunOutput, TraceOutput } from "../types.ts";
import { buildRunner, findMainClass, parseRunnerOutput, userSources, type JavaSource } from "./harness.ts";
import { TRACER_SOURCE } from "./tracer.ts";

const COMPILE_TIMEOUT = 20_000;
const RUN_TIMEOUT = 10_000;

export type JavaMode = "local" | "piston" | "disabled";

export function javaMode(): JavaMode {
  const m = process.env.JAVA_RUNNER;
  if (m === "local" || m === "piston" || m === "disabled") return m;
  return process.env.NODE_ENV === "production" ? "disabled" : "local";
}

function cleanCompileErrors(stderr: string): string {
  return stderr
    .split("\n")
    .filter((l) => !l.startsWith("Picked up JAVA_TOOL_OPTIONS"))
    .join("\n")
    .trim();
}

// ---------- Local ----------

async function compileLocal(job: Job, files: JavaSource[]): Promise<string | null> {
  const out = path.join(job.dir, "out");
  await mkdir(out);
  if (job.uid) await chown(out, job.uid, job.uid);
  for (const f of files) await writeFile(path.join(job.dir, f.name), f.content, "utf8");
  const res = await exec(
    "javac",
    ["-J-XX:-UsePerfData", "-J-Xmx256m", "-encoding", "UTF-8", "-nowarn", "-g", "-d", "out", ...files.map((f) => f.name)],
    job,
    COMPILE_TIMEOUT,
  );
  if (res.timedOut) return "Compilation trop longue (délai dépassé).";
  if (res.code !== 0) return cleanCompileErrors(res.stderr) || "Erreur de compilation.";
  return null;
}

function runLocal(job: Job, mainClass: string, stdin: string) {
  return exec("java", ["-Xss8m", "-Xmx256m", "-XX:+UseSerialGC", "-XX:-UsePerfData", "-cp", "out", mainClass], job, RUN_TIMEOUT, { stdin });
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

  return withJob(async (job) => {
    const ce = await compileLocal(job, files);
    if (ce) return { ok: false, stdout: "", stderr: "", error: ce, timeMs: 0 };
    return runResult(await runLocal(job, main, stdin));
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
  // Balise tirée au hasard : le programme de l'élève ne peut pas écrire de faux résultats à l'aveugle.
  const mark = `@@${randomUUID()}@@`;
  const all = [buildRunner(tests, mark), ...files];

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
    const out = await withJob(async (job) => {
      const ce = await compileLocal(job, all);
      if (ce) return ce;
      return runLocal(job, "__Runner", "");
    });
    if (typeof out === "string") return { fatal: out, results: [], totalMs: 0 };
    proc = out;
  }

  const results = parseRunnerOutput(proc.stdout, tests, mark);
  let fatal: string | null = null;
  if (proc.timedOut) fatal = `Délai de ${RUN_TIMEOUT / 1000} s dépassé (boucle infinie ?). Les tests suivants n'ont pas été exécutés.`;
  else if (proc.code !== 0 && proc.stderr.trim()) fatal = proc.stderr.trim();
  return { fatal, results, totalMs: Math.round(proc.ms) };
}

// ---------- Enregistrement pas à pas (local uniquement) ----------

/** Compile l'enregistreur JDI une seule fois, dans un dossier nommé par son empreinte. */
async function tracerDir(): Promise<string> {
  const dir = path.join(tmpdir(), `reviscode-tracer-${createHash("sha1").update(TRACER_SOURCE).digest("hex").slice(0, 12)}`);
  try {
    await access(path.join(dir, "RcTracer.class"));
    return dir;
  } catch {
    /* pas encore compilé */
  }
  const tmp = await mkdtemp(path.join(tmpdir(), "reviscode-tracer-"));
  await writeFile(path.join(tmp, "RcTracer.java"), TRACER_SOURCE, "utf8");
  const res = await exec("javac", ["-encoding", "UTF-8", "-nowarn", "-d", ".", "RcTracer.java"], { dir: tmp }, COMPILE_TIMEOUT);
  if (res.code !== 0) throw new Error(`Enregistreur Java : ${cleanCompileErrors(res.stderr)}`);
  await chmod(tmp, 0o755); // lisible par l'utilisateur jetable
  await rename(tmp, dir).catch(() => rm(tmp, { recursive: true, force: true })); // une autre requête a pu finir avant
  return dir;
}

/** Rejoue `main` (test absent) ou un seul test, étape par étape. */
export async function traceJava(code: string, test?: TestCase): Promise<TraceOutput> {
  const failed = (error: string): TraceOutput => ({ steps: [], error, stopped: false });
  if (javaMode() !== "local") return failed("La simulation 3D du code Java demande l'exécution locale (JAVA_RUNNER=local).");
  const { files, error } = userSources(code);
  if (error) return failed(error);
  const main = test ? "__Runner" : findMainClass(code);
  if (!main) return failed("Aucune méthode `public static void main(String[] args)` trouvée.");
  try {
    const tool = await tracerDir();
    return await withJob(async (job) => {
      const ce = await compileLocal(job, test ? [buildRunner([test]), ...files] : files);
      if (ce) return failed(ce);
      const r = await exec("java", ["-Dfile.encoding=UTF-8", "-Xmx256m", "-XX:-UsePerfData", "-cp", tool, "RcTracer", path.join(job.dir, "out"), main, test ? "__t0" : "main", "trace.json"], job, 25_000);
      if (r.timedOut) return failed("Simulation trop longue : délai dépassé.");
      const out = JSON.parse(await readFile(path.join(job.dir, "trace.json"), "utf8")) as TraceOutput;
      const result = test ? parseRunnerOutput(r.stdout, [test])[0] : null;
      if (result?.error && !out.stopped) out.error = result.error;
      return out;
    });
  } catch (e) {
    return failed((e as Error).message);
  }
}
