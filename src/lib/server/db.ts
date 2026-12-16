// Base SQLite, avec le client libSQL :
//  - en ligne  : Turso (TURSO_DATABASE_URL et TURSO_AUTH_TOKEN, créés par l'intégration Vercel) ;
//  - en local ou sur un serveur : un fichier, DATA_DIR/reviscode.db.
// Aucune importation « @/ » ici : scripts/admin.ts l'utilise directement avec node.

import { createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import type { Client, InArgs, InStatement } from "@libsql/client";
import { type Account, type Award, type ExerciseScore, pointsFor } from "../points.ts";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    pseudo TEXT NOT NULL,
    pseudo_key TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  )`,
  "CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id)",
  `CREATE TABLE IF NOT EXISTS scores (
    user_id INTEGER NOT NULL,
    exercise TEXT NOT NULL,
    failures INTEGER NOT NULL DEFAULT 0,
    solution_seen INTEGER NOT NULL DEFAULT 0,
    points INTEGER,
    solved_at INTEGER,
    PRIMARY KEY (user_id, exercise)
  )`,
  "CREATE INDEX IF NOT EXISTS scores_solved ON scores(solved_at)",
  // Compteurs (essais de mot de passe, exécutions) et verrous, communs à toutes les instances du site.
  "CREATE TABLE IF NOT EXISTS limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, until INTEGER NOT NULL)",
];

async function connect(): Promise<Client> {
  const url = process.env.TURSO_DATABASE_URL;
  let client: Client;
  if (url) {
    const { createClient } = await import("@libsql/client/web");
    client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  } else {
    const dir = path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR ?? "data");
    mkdirSync(dir, { recursive: true });
    const { createClient } = await import("@libsql/client");
    client = createClient({ url: `file:${path.join(dir, "reviscode.db")}` });
    await client.execute("PRAGMA journal_mode = WAL");
  }
  await client.batch(SCHEMA, "write");
  return client;
}

const globals = globalThis as unknown as { __rcDb?: Promise<Client> };

function db(): Promise<Client> {
  globals.__rcDb ??= connect().catch((e) => {
    globals.__rcDb = undefined; // nouvel essai à la prochaine demande
    throw e;
  });
  return globals.__rcDb;
}

/** Lignes d'une requête, en objets simples. */
export async function all<T>(sql: string, args: InArgs = []): Promise<T[]> {
  const r = await (await db()).execute({ sql, args });
  return r.rows.map((row) => Object.fromEntries(r.columns.map((c, i) => [c, row[i]]))) as T[];
}
const one = async <T>(sql: string, args: InArgs = []) => (await all<T>(sql, args))[0] as T | undefined;
/** Nombre de lignes modifiées. */
const run = async (sql: string, args: InArgs = []) => (await (await db()).execute({ sql, args })).rowsAffected;
/** Plusieurs écritures, toutes appliquées ou aucune. */
const batch = async (statements: InStatement[]) => (await db()).batch(statements, "write");

// ---------- Limites et verrous ----------

const hide = (key: string) => createHash("sha256").update(key).digest("base64url"); // pas d'adresse IP en clair

/** Vrai si `key` a déjà atteint `max` passages pendant la fenêtre. */
export async function tooMany(key: string, max: number, windowMs: number): Promise<boolean> {
  const now = Date.now();
  if (Math.random() < 0.02) await run("DELETE FROM limits WHERE until < ?", [now]);
  const r = await one<{ count: number }>(
    `INSERT INTO limits (key, count, until) VALUES (?, 1, ?)
     ON CONFLICT (key) DO UPDATE SET count = CASE WHEN until < ? THEN 1 ELSE count + 1 END, until = CASE WHEN until < ? THEN excluded.until ELSE until END
     RETURNING count`,
    [hide(key), now + windowMs, now, now],
  );
  return r!.count > max;
}

/** Pose un verrou qui expire seul ; faux s'il est déjà pris. */
export async function lock(key: string, ms: number): Promise<boolean> {
  const now = Date.now();
  const n = await run("INSERT INTO limits (key, count, until) VALUES (?, 1, ?) ON CONFLICT (key) DO UPDATE SET until = excluded.until WHERE until < ?", [hide(key), now + ms, now]);
  return n > 0;
}
export const unlock = (key: string) => run("DELETE FROM limits WHERE key = ?", [hide(key)]);

// ---------- Utilisateurs ----------

export interface User {
  id: number;
  pseudo: string;
}

export const pseudoKey = (pseudo: string) => pseudo.normalize("NFKC").toLowerCase();

/** null : pseudo déjà pris. */
export async function createUser(pseudo: string, password: string): Promise<User | null> {
  const r = await one<{ id: number }>(
    "INSERT INTO users (pseudo, pseudo_key, password, created_at) VALUES (?, ?, ?, ?) ON CONFLICT (pseudo_key) DO NOTHING RETURNING id",
    [pseudo, pseudoKey(pseudo), password, Date.now()],
  );
  return r ? { id: r.id, pseudo } : null;
}

export const findUser = (pseudo: string) => one<User & { password: string }>("SELECT id, pseudo, password FROM users WHERE pseudo_key = ?", [pseudoKey(pseudo)]);

export const setPassword = (userId: number, password: string) =>
  batch([
    { sql: "UPDATE users SET password = ? WHERE id = ?", args: [password, userId] },
    { sql: "DELETE FROM sessions WHERE user_id = ?", args: [userId] },
  ]);

export const deleteUser = (userId: number) =>
  batch([
    { sql: "DELETE FROM sessions WHERE user_id = ?", args: [userId] },
    { sql: "DELETE FROM scores WHERE user_id = ?", args: [userId] },
    { sql: "DELETE FROM users WHERE id = ?", args: [userId] },
  ]);

// ---------- Sessions ----------

export const addSession = (tokenHash: string, userId: number, expiresAt: number) =>
  batch([
    { sql: "DELETE FROM sessions WHERE expires_at < ?", args: [Date.now()] },
    { sql: "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)", args: [tokenHash, userId, expiresAt] },
  ]);

export const sessionUser = (tokenHash: string) =>
  one<User>("SELECT u.id, u.pseudo FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?", [tokenHash, Date.now()]);

export const removeSession = (tokenHash: string) => run("DELETE FROM sessions WHERE token_hash = ?", [tokenHash]);

// ---------- Points ----------

async function exerciseScore(userId: number, exercise: string): Promise<ExerciseScore> {
  const r = await one<{ failures: number; solution_seen: number; points: number | null }>(
    "SELECT failures, solution_seen, points FROM scores WHERE user_id = ? AND exercise = ?",
    [userId, exercise],
  );
  return { failures: r?.failures ?? 0, solutionSeen: !!r?.solution_seen, points: r?.points ?? null };
}

/** La solution a été affichée : l'exercice ne rapporte plus rien, sauf s'il est déjà réussi. */
export const markSolutionSeen = (userId: number, exercise: string) =>
  run(
    `INSERT INTO scores (user_id, exercise, solution_seen) VALUES (?, ?, 1)
     ON CONFLICT (user_id, exercise) DO UPDATE SET solution_seen = 1 WHERE points IS NULL`,
    [userId, exercise],
  );

/** Enregistre une soumission déjà corrigée. */
export async function recordAttempt(userId: number, exercise: string, passed: boolean): Promise<Award> {
  const previous = await rowOf(userId);
  let before: ExerciseScore;
  let gained = 0;
  for (;;) {
    before = await exerciseScore(userId, exercise);
    if (before.points !== null) break;
    if (!passed) {
      await run(
        "INSERT INTO scores (user_id, exercise, failures) VALUES (?, ?, 1) ON CONFLICT (user_id, exercise) DO UPDATE SET failures = failures + 1 WHERE points IS NULL",
        [userId, exercise],
      );
      break;
    }
    gained = pointsFor(before.failures, before.solutionSeen);
    // N'écrit que si rien n'a changé depuis la lecture (autre onglet, solution affichée) ; sinon on relit.
    const written = await run(
      `INSERT INTO scores (user_id, exercise, points, solved_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (user_id, exercise) DO UPDATE SET points = excluded.points, solved_at = excluded.solved_at
       WHERE points IS NULL AND failures = ? AND solution_seen = ?`,
      [userId, exercise, gained, Date.now(), before.failures, Number(before.solutionSeen)],
    );
    if (written) break;
    gained = 0;
  }
  const already = before.points !== null;
  const row = gained ? await rowOf(userId) : previous;
  return {
    gained,
    first: passed && !already && before.failures === 0 && !before.solutionSeen,
    already,
    solutionSeen: before.solutionSeen,
    total: row?.points ?? 0,
    rank: row?.rank ?? null,
    previousRank: previous?.rank ?? null,
    next: pointsFor(before.failures + (passed ? 0 : 1), before.solutionSeen),
  };
}

// ---------- Classement ----------

export interface Row {
  id: number;
  pseudo: string;
  points: number;
  solved: number;
  /** Exercices réussis du premier coup. */
  perfect: number;
  rank: number;
}

// À égalité, le premier arrivé à ce total passe devant.
const RANKING = `
  SELECT u.id, u.pseudo, SUM(s.points) AS points, COUNT(*) AS solved, SUM(s.points = 5) AS perfect,
         ROW_NUMBER() OVER (ORDER BY SUM(s.points) DESC, MAX(s.solved_at), u.id) AS rank
  FROM scores s JOIN users u ON u.id = s.user_id
  WHERE s.points > 0 AND s.solved_at >= ?
  GROUP BY u.id`;

export const ranking = (since = 0, limit = 100) => all<Row>(`${RANKING} ORDER BY rank LIMIT ?`, [since, limit]);

export const rowOf = (userId: number, since = 0) => one<Row>(`SELECT * FROM (${RANKING}) WHERE id = ?`, [since, userId]);

export const players = async (since = 0) =>
  (await one<{ n: number }>("SELECT COUNT(DISTINCT user_id) AS n FROM scores WHERE points > 0 AND solved_at >= ?", [since]))!.n;

export async function accountOf(user: User): Promise<Account> {
  const [rows, row, count] = await Promise.all([
    all<{ exercise: string; failures: number; solution_seen: number; points: number | null }>(
      "SELECT exercise, failures, solution_seen, points FROM scores WHERE user_id = ?",
      [user.id],
    ),
    rowOf(user.id),
    players(),
  ]);
  return {
    pseudo: user.pseudo,
    points: row?.points ?? 0,
    solved: rows.filter((r) => r.points !== null).length,
    rank: row?.rank ?? null,
    players: count,
    exercises: Object.fromEntries(rows.map((r) => [r.exercise, { failures: r.failures, solutionSeen: !!r.solution_seen, points: r.points }])),
  };
}
