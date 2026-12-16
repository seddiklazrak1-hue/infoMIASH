import { getExercise } from "@/content";
import { currentUser } from "@/lib/server/auth";
import { markSolutionSeen } from "@/lib/server/db";
import { fail, readBody } from "@/lib/server/http";

/** Donne la solution et le note : elle annule les points de l'exercice s'il n'est pas déjà réussi. */
export async function POST(request: Request) {
  const body = await readBody(request);
  if (body instanceof Response) return body;
  const found = getExercise(String(body.moduleId), String(body.exerciseId));
  if (!found) return fail(404, "Exercice inconnu.");
  const user = await currentUser();
  if (user) await markSolutionSeen(user.id, `${found.module.id}/${found.exercise.id}`);
  return Response.json({ solution: found.exercise.solutionCode });
}
