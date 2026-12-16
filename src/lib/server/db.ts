// Base SQLite (module intégré à Node) : un seul fichier, DATA_DIR/reviscode.db.
// Aucune importation « @/ » ici : scripts/admin.ts l'utilise directement avec node.

import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { type Account, type Award, type ExerciseScore, pointsFor } from "../points.ts";

const DIR = path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR ?? "data");
const KEPT_BACKUPS = 14;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  pseudo TEXT NOT NULL,
  pseudo_key TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  created_at INTEGER NOT NULL
) STRICT;
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS scores (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise TEXT NOT NULL,
  failures INTEGER NOT NULL DEFAULT 0,
  solution_seen INTEGER NOT NULL DEFAULT 0,
  points INTEGER,
  solved_at INTEGER,
  PRIMARY KEY (user_id, exercise)
) STRICT;
CREATE INDEX IF NOT EXISTS scores_solved ON scores(solved_at);
`;

const globals = globalThis as unknown as { __rcDb?: DatabaseSync };

export function db(): DatabaseSync {
  if (globals.__rcDb) return globals.__rcDb;
  mkdirSync(DIR, { recursive: true });
  // Chargé à la demande : le module n'existe pas sur tous les hébergeurs.
  const sqlite = process.getBuiltinModule("node:sqlite");
  const d = new sqlite.DatabaseSync(path.join(DIR, "reviscode.db"));
  d.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  d.exec(SCHEMA);
  globals.__rcDb = d;
  return d;
}

/** Copie cohérente de la base, une par jour, dans DATA_DIR/sauvegardes. */
export function backup(): string {
  const dir = path.join(DIR, "sauvegardes");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `reviscode-${new Date().toISOString().slice(0, 10)}.db`);
  if (!existsSync(file)) db().prepare("VACUUM INTO ?").run(file);
  const old = readdirSync(dir).filter((f) => /^reviscode-.*\.db$/.test(f)).sort().slice(0, -KEPT_BACKUPS);
  for (const f of old) rmSync(path.join(dir, f), { force: true });
  return file;
}

function transaction<T>(fn: () => T): T {
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  try {
    const out = fn();
    d.exec("COMMIT");
    return out;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

// ---------- Utilisateurs ----------

export interface User {
  id: number;
  pseudo: string;
}

export const pseudoKey = (pseudo: string) => pseudo.normalize("NFKC").toLowerCase();

/** null : pseudo déjà pris. */
export function createUser(pseudo: string, password: string): User | null {
  const r = db()
    .prepare("INSERT INTO users (pseudo, pseudo_key, password, created_at) VALUES (?, ?, ?, ?) ON CONFLICT (pseudo_key) DO NOTHING")
    .run(pseudo, pseudoKey(pseudo), password, Date.now());
  return r.changes ? { id: Number(r.lastInsertRowid), pseudo } : null;
}

export function findUser(pseudo: string): (User & { password: string }) | undefined {
  return db().prepare("SELECT id, pseudo, password FROM users WHERE pseudo_key = ?").get(pseudoKey(pseudo)) as (User & { password: string }) | undefined;
}

export function setPassword(userId: number, password: string) {
  transaction(() => {
    db().prepare("UPDATE users SET password = ? WHERE id = ?").run(password, userId);
    db().prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
  });
}

export function deleteUser(userId: number) {
  db().prepare("DELETE FROM users WHERE id = ?").run(userId);
}

// ---------- Sessions ----------

export function addSession(tokenHash: string, userId: number, expiresAt: number) {
  db().prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  db().prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(tokenHash, userId, expiresAt);
}

export function sessionUser(tokenHash: string): User | undefined {
  return db()
    .prepare("SELECT u.id, u.pseudo FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?")
    .get(tokenHash, Date.now()) as User | undefined;
}

export function removeSession(tokenHash: string) {
  db().prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
}

// ---------- Points ----------

export function exerciseScore(userId: number, exercise: string): ExerciseScore {
  const r = db().prepare("SELECT failures, solution_seen, points FROM scores WHERE user_id = ? AND exercise = ?").get(userId, exercise) as
    | { failures: number; solution_seen: number; points: number | null }
    | undefined;
  return { failures: r?.failures ?? 0, solutionSeen: !!r?.solution_seen, points: r?.points ?? null };
}

/** La solution a été affichée : l'exercice ne rapporte plus rien, sauf s'il est déjà réussi. */
export function markSolutionSeen(userId: number, exercise: string) {
  db()
    .prepare(
      `INSERT INTO scores (user_id, exercise, solution_seen) VALUES (?, ?, 1)
       ON CONFLICT (user_id, exercise) DO UPDATE SET solution_seen = 1 WHERE points IS NULL`,
    )
    .run(userId, exercise);
}

/** Enregistre une soumission déjà corrigée par le serveur. */
export function recordAttempt(userId: number, exercise: string, passed: boolean): Award {
  return transaction(() => {
    const before = exerciseScore(userId, exercise);
    const previousRank = rankOf(userId);
    const already = before.points !== null;
    let gained = 0;
    if (!already) {
      if (passed) {
        gained = pointsFor(before.failures, before.solutionSeen);
        db()
          .prepare(
            `INSERT INTO scores (user_id, exercise, points, solved_at) VALUES (?, ?, ?, ?)
             ON CONFLICT (user_id, exercise) DO UPDATE SET points = excluded.points, solved_at = excluded.solved_at`,
          )
          .run(userId, exercise, gained, Date.now());
      } else {
        db()
          .prepare("INSERT INTO scores (user_id, exercise, failures) VALUES (?, ?, 1) ON CONFLICT (user_id, exercise) DO UPDATE SET failures = failures + 1")
          .run(userId, exercise);
      }
    }
    const after = exerciseScore(userId, exercise);
    return {
      gained,
      first: passed && !already && before.failures === 0 && !before.solutionSeen,
      already,
      solutionSeen: after.solutionSeen,
      total: totalOf(userId),
      rank: rankOf(userId),
      previousRank,
      next: pointsFor(after.failures, after.solutionSeen),
    };
  });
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

export function ranking(since = 0, limit = 100): Row[] {
  return db().prepare(`${RANKING} ORDER BY rank LIMIT ?`).all(since, limit) as unknown as Row[];
}

export function rowOf(userId: number, since = 0): Row | undefined {
  return db().prepare(`SELECT * FROM (${RANKING}) WHERE id = ?`).get(since, userId) as unknown as Row | undefined;
}

const rankOf = (userId: number) => rowOf(userId)?.rank ?? null;
const totalOf = (userId: number) => rowOf(userId)?.points ?? 0;

export function players(since = 0): number {
  return (db().prepare("SELECT COUNT(DISTINCT user_id) AS n FROM scores WHERE points > 0 AND solved_at >= ?").get(since) as { n: number }).n;
}

export function accountOf(user: User): Account {
  const rows = db().prepare("SELECT exercise, failures, solution_seen, points FROM scores WHERE user_id = ?").all(user.id) as unknown as {
    exercise: string;
    failures: number;
    solution_seen: number;
    points: number | null;
  }[];
  return {
    pseudo: user.pseudo,
    points: totalOf(user.id),
    solved: rows.filter((r) => r.points !== null).length,
    rank: rankOf(user.id),
    players: players(),
    exercises: Object.fromEntries(rows.map((r) => [r.exercise, { failures: r.failures, solutionSeen: !!r.solution_seen, points: r.points }])),
  };
}
