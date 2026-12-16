import { ACCOUNTS } from "@/lib/features";
import { openSession } from "@/lib/server/auth";
import { accountOf, createUser, findUser, tooMany } from "@/lib/server/db";
import { clientIp, fail, readBody } from "@/lib/server/http";
import { hashPassword } from "@/lib/server/password";

export async function POST(request: Request) {
  if (!ACCOUNTS) return fail(404, "Les comptes ne sont pas disponibles sur cette version du site.");
  const body = await readBody(request);
  if (body instanceof Response) return body;
  const pseudo = String(body.pseudo ?? "").trim().normalize("NFKC");
  const password = String(body.password ?? "");
  if (!/^[\p{L}\p{N}_.-]{3,20}$/u.test(pseudo)) return fail(400, "Le pseudo doit faire 3 à 20 caractères : lettres, chiffres, point, tiret ou _.");
  if (password.length < 8 || password.length > 200) return fail(400, "Le mot de passe doit faire au moins 8 caractères.");
  if (password.toLowerCase().includes(pseudo.toLowerCase())) return fail(400, "Le mot de passe ne doit pas contenir le pseudo.");
  if (await findUser(pseudo)) return fail(409, "Ce pseudo est déjà pris.");
  // Large : toute une salle de TD partage souvent la même adresse.
  if (await tooMany(`inscription:${clientIp(request)}`, 60, 3_600_000)) return fail(429, "Trop d'inscriptions depuis ce réseau : réessayez plus tard.");
  const user = await createUser(pseudo, await hashPassword(password));
  if (!user) return fail(409, "Ce pseudo est déjà pris.");
  await openSession(user.id);
  return Response.json(await accountOf(user));
}
