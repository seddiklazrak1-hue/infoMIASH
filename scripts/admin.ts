// Gestion des comptes, depuis le serveur.
// Usage : node scripts/admin.ts liste | mot-de-passe <pseudo> | supprimer <pseudo> | sauvegarde

import { randomBytes } from "node:crypto";
import { backup, db, deleteUser, findUser, setPassword } from "../src/lib/server/db.ts";
import { hashPassword } from "../src/lib/server/password.ts";

const [action, pseudo] = process.argv.slice(2);

function user() {
  const u = pseudo && findUser(pseudo);
  if (!u) {
    console.error(`Compte introuvable : ${pseudo ?? "(pseudo manquant)"}`);
    process.exit(1);
  }
  return u;
}

if (action === "liste") {
  console.table(
    db()
      .prepare(
        `SELECT u.pseudo, date(u.created_at / 1000, 'unixepoch') AS inscrit, COALESCE(SUM(s.points), 0) AS points
         FROM users u LEFT JOIN scores s ON s.user_id = u.id GROUP BY u.id ORDER BY points DESC`,
      )
      .all()
      .map((r) => ({ ...r })),
  );
} else if (action === "mot-de-passe") {
  const u = user();
  const temporary = randomBytes(9).toString("base64url");
  setPassword(u.id, await hashPassword(temporary));
  console.log(`Mot de passe provisoire de ${u.pseudo} : ${temporary}\nToutes ses sessions sont fermées.`);
} else if (action === "supprimer") {
  const u = user();
  deleteUser(u.id);
  console.log(`Compte ${u.pseudo} supprimé, avec ses points.`);
} else if (action === "sauvegarde") {
  console.log(backup());
} else {
  console.log("Usage : node scripts/admin.ts liste | mot-de-passe <pseudo> | supprimer <pseudo> | sauvegarde");
}
