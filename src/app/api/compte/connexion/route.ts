import { ACCOUNTS } from "@/lib/features";
import { openSession } from "@/lib/server/auth";
import { accountOf, findUser, pseudoKey } from "@/lib/server/db";
import { clientIp, fail, readBody, tooMany } from "@/lib/server/http";
import { checkPassword } from "@/lib/server/password";

export async function POST(request: Request) {
  if (!ACCOUNTS) return fail(404, "Les comptes ne sont pas disponibles sur cette version du site.");
  const body = await readBody(request);
  if (body instanceof Response) return body;
  const pseudo = String(body.pseudo ?? "").trim().slice(0, 40);
  const ip = clientIp(request);
  if (tooMany(`connexion:${ip}:${pseudoKey(pseudo)}`, 8, 900_000) || tooMany(`connexion:${ip}`, 150, 900_000))
    return fail(429, "Trop d'essais : réessayez dans 15 minutes.");
  const user = findUser(pseudo);
  if (!(await checkPassword(String(body.password ?? "").slice(0, 200), user?.password)) || !user) return fail(401, "Pseudo ou mot de passe incorrect.");
  await openSession(user.id);
  return Response.json(accountOf(user));
}
