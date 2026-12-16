// Lancement des programmes (javac, java, python3) dans un dossier temporaire, avec délai.
//
// Sur le site en ligne, ce fichier tourne dans le conteneur « runner » (voir compose.yaml), avec
// SANDBOX_UID_BASE défini : chaque exécution prend une place, l'utilisateur Linux de cette place
// n'a accès qu'à son propre dossier, et tous ses processus sont tués à la fin.
// Sans SANDBOX_UID_BASE (développement), le code tourne avec vos droits : jamais en public.

import { spawn } from "node:child_process";
import { chmod, chown, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const MAX_OUT = 200_000;
const UID_BASE = Number(process.env.SANDBOX_UID_BASE) || null;
const SLOTS = Number(process.env.RUN_SLOTS) || 3;
const MAX_WAITING = 40;

export interface Job {
  dir: string;
  uid?: number;
}

export interface Proc {
  code: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
  ms: number;
}

/** Limites du noyau : nombre de processus, taille des fichiers (Ko), temps processeur (s), mémoire (Ko). */
const limits = (memoryKb?: number) => `ulimit -u 256 -f 20480 -t 40 -c 0${memoryKb ? ` -v ${memoryKb}` : ""}; exec "$@"`;

export function exec(cmd: string, args: string[], job: Job, timeout: number, opts: { stdin?: string; memoryKb?: number } = {}): Promise<Proc> {
  return new Promise((resolve) => {
    const start = performance.now();
    // Environnement minimal : aucun secret du serveur n'est visible par le programme lancé.
    const env = { PATH: process.env.PATH, LANG: "C.UTF-8", HOME: job.dir, TMPDIR: job.dir } as unknown as NodeJS.ProcessEnv;
    if (process.env.JAVA_HOME) env.JAVA_HOME = process.env.JAVA_HOME;
    const [file, argv] = job.uid ? ["bash", ["-c", limits(opts.memoryKb), "_", cmd, ...args]] : [cmd, args];
    // Groupe à part : le délai doit aussi tuer les programmes lancés par l'enregistreur JDI.
    const child = spawn(file, argv, { cwd: job.dir, env, detached: true, uid: job.uid, gid: job.uid });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try {
        process.kill(-child.pid!, "SIGKILL");
      } catch {
        child.kill("SIGKILL");
      }
    }, timeout);
    child.stdout.setEncoding("utf8").on("data", (d) => {
      if (stdout.length < MAX_OUT) stdout += d;
    });
    child.stderr.setEncoding("utf8").on("data", (d) => {
      if (stderr.length < MAX_OUT) stderr += d;
    });
    child.on("error", (e) => {
      stderr += String(e);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr, timedOut, ms: performance.now() - start });
    });
    child.stdin.on("error", () => {}); // programme terminé sans lire son entrée
    child.stdin.end(opts.stdin ?? "");
  });
}

// ---------- Places et file d'attente ----------

const free = Array.from({ length: SLOTS }, (_, i) => i);
const waiting: ((slot: number) => void)[] = [];

function acquire(): Promise<number> {
  const slot = free.pop();
  if (slot !== undefined) return Promise.resolve(slot);
  if (waiting.length >= MAX_WAITING) return Promise.reject(new Error("Trop d'exécutions en cours : réessayez dans quelques secondes."));
  return new Promise((resolve) => waiting.push(resolve));
}

function release(slot: number) {
  const next = waiting.shift();
  if (next) next(slot);
  else free.push(slot);
}

/** Tue tout ce que l'utilisateur jetable a pu laisser tourner, même détaché. */
const killAll = (uid: number) =>
  new Promise<void>((resolve) => {
    const p = spawn("bash", ["-c", "kill -9 -1"], { uid, gid: uid, stdio: "ignore" });
    p.on("close", () => resolve());
    p.on("error", () => resolve());
  });

export async function withJob<T>(fn: (job: Job) => Promise<T>): Promise<T> {
  const slot = await acquire();
  const uid = UID_BASE ? UID_BASE + slot : undefined;
  let dir: string | null = null;
  try {
    dir = await mkdtemp(path.join(tmpdir(), "reviscode-"));
    if (uid) {
      await chown(dir, uid, uid);
      await chmod(dir, 0o700);
    }
    return await fn({ dir, uid });
  } finally {
    if (uid) await killAll(uid);
    if (dir) await rm(dir, { recursive: true, force: true }).catch(() => {});
    release(slot);
  }
}
