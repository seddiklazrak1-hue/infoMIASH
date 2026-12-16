import { closeSession, currentUser } from "@/lib/server/auth";
import { accountOf, deleteUser, findUser } from "@/lib/server/db";
import { fail, readBody, tooMany } from "@/lib/server/http";
import { checkPassword } from "@/lib/server/password";

/** Compte connecté, ou null. */
export async function GET() {
  const user = await currentUser();
  return Response.json(user && accountOf(user), { headers: { "cache-control": "no-store" } });
}

/** Suppression définitive du compte et de ses points. */
export async function DELETE(request: Request) {
  const body = await readBody(request);
  if (body instanceof Response) return body;
  const user = await currentUser();
  if (!user) return fail(401, "Vous n'êtes pas connecté.");
  if (tooMany(`suppression:${user.id}`, 5, 900_000)) return fail(429, "Trop d'essais : réessayez dans 15 minutes.");
  if (!(await checkPassword(String(body.password ?? "").slice(0, 200), findUser(user.pseudo)?.password))) return fail(403, "Mot de passe incorrect.");
  deleteUser(user.id);
  await closeSession();
  return Response.json(null);
}
