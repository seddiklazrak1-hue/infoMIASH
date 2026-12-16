import { closeSession, currentUser } from "@/lib/server/auth";
import { accountOf, deleteUser, findUser, tooMany } from "@/lib/server/db";
import { fail, readBody, } from "@/lib/server/http";
import { checkPassword } from "@/lib/server/password";

/** Compte connecté, ou null. */
export async function GET() {
  const user = await currentUser();
  return Response.json(user && (await accountOf(user)), { headers: { "cache-control": "no-store" } });
}

/** Suppression définitive du compte et de ses points. */
export async function DELETE(request: Request) {
  const body = await readBody(request);
  if (body instanceof Response) return body;
  const user = await currentUser();
  if (!user) return fail(401, "Vous n'êtes pas connecté.");
  if (await tooMany(`suppression:${user.id}`, 5, 900_000)) return fail(429, "Trop d'essais : réessayez dans 15 minutes.");
  if (!(await checkPassword(String(body.password ?? "").slice(0, 200), (await findUser(user.pseudo))?.password))) return fail(403, "Mot de passe incorrect.");
  await closeSession();
  await deleteUser(user.id);
  return Response.json(null);
}
