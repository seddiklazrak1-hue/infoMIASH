import { getExercise } from "@/content";
import { type Award, isCounted, isPassed } from "@/lib/points";
import { currentUser } from "@/lib/server/auth";
import { recordAttempt } from "@/lib/server/db";
import { execute } from "@/lib/server/execute";
import { exclusive, fail, readBody } from "@/lib/server/http";
import type { TestRunOutput } from "@/lib/types";

export const maxDuration = 90;

export interface SubmissionReply {
  /** null : échec constaté par le navigateur, qui a déjà le détail. */
  output: TestRunOutput | null;
  /** null : soumission non comptée (code qui ne compile pas, panne). */
  award: Award | null;
}

/** Corrige le code sur le serveur, avec tous les tests, puis attribue les points. */
export async function POST(request: Request) {
  const body = await readBody(request);
  if (body instanceof Response) return body;
  const user = await currentUser();
  if (!user) return fail(401, "Connectez-vous pour marquer des points.");
  const found = getExercise(String(body.moduleId), String(body.exerciseId));
  const code = body.code;
  if (!found) return fail(404, "Exercice inconnu.");
  if (typeof code !== "string" || code.length > 100_000) return fail(400, "Code manquant ou trop long.");
  const { module, exercise } = found;

  const key = `${module.id}/${exercise.id}`;

  // Python : un échec constaté dans le navigateur est noté sans rejouer le code (le déclarer à tort
  // ne peut que coûter des points). Une réussite est toujours revérifiée ci-dessous.
  if (body.failed === true && module.language === "python") return Response.json({ output: null, award: await recordAttempt(user.id, key, false) } satisfies SubmissionReply);

  return exclusive(user.id, async () => {
    let output: TestRunOutput;
    try {
      output = await execute(
        module.language === "java"
          ? { kind: "java-test", code, tests: exercise.testCases }
          : { kind: "python-test", code, tests: exercise.testCases, files: exercise.setupFiles },
      );
    } catch (e) {
      console.error("exécution impossible :", e);
      return fail(503, `Correction indisponible : ${(e as Error).message}`);
    }
    const passed = isPassed(output, exercise.testCases.length);
    const award = isCounted(output) ? await recordAttempt(user.id, key, passed) : null;
    return Response.json({ output, award } satisfies SubmissionReply);
  });
}
