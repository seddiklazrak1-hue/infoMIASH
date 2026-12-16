// Gestion des comptes.
// Usage : npm run admin -- liste | mot-de-passe <pseudo> | supprimer <pseudo> | sauvegarde
// Agit sur la base en ligne si .env.admin contient TURSO_DATABASE_URL, sinon sur la base locale.

import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { all, deleteUser, findUser, setPassword } from "../src/lib/server/db.ts";
import { hashPassword } from "../src/lib/server/password.ts";

const [action, pseudo] = process.argv.slice(2);
console.log(`Base : ${process.env.TURSO_DATABASE_URL ? "en ligne" : "locale"}`);

async function user() {
  const u = pseudo && (await findUser(pseudo));
  if (!u) {
    console.error(`Compte introuvable : ${pseudo ?? "(pseudo manquant)"}`);
    process.exit(1);
  }
  return u;
}

if (action === "liste") {
  console.table(
    await all(
      `SELECT u.pseudo, date(u.created_at / 1000, 'unixepoch') AS inscrit, COALESCE(SUM(s.points), 0) AS points
       FROM users u LEFT JOIN scores s ON s.user_id = u.id GROUP BY u.id ORDER BY points DESC`,
    ),
  );
} else if (action === "mot-de-passe") {
  const u = await user();
  const temporary = randomBytes(9).toString("base64url");
  await setPassword(u.id, await hashPassword(temporary));
  console.log(`Mot de passe provisoire de ${u.pseudo} : ${temporary}\nToutes ses sessions sont fermées.`);
} else if (action === "supprimer") {
  const u = await user();
  await deleteUser(u.id);
  console.log(`Compte ${u.pseudo} supprimé, avec ses points.`);
} else if (action === "sauvegarde") {
  const dir = path.resolve(process.env.DATA_DIR ?? "data", "sauvegardes");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `reviscode-${new Date().toISOString().slice(0, 10)}.json`);
  writeFileSync(file, JSON.stringify({ users: await all("SELECT * FROM users"), scores: await all("SELECT * FROM scores") }), { mode: 0o600 });
  console.log(file);
} else {
  console.log("Usage : npm run admin -- liste | mot-de-passe <pseudo> | supprimer <pseudo> | sauvegarde");
}
