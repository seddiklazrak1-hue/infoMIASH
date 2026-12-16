import { getExercise } from "@/content";
import type { Award } from "@/lib/points";
import { currentUser } from "@/lib/server/auth";
import { recordAttempt } from "@/lib/server/db";
import { execute } from "@/lib/server/execute";
import { exclusive, fail, readBody } from "@/lib/server/http";
import type { TestRunOutput } from "@/lib/types";

export interface SubmissionReply {
  output: TestRunOutput;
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
    // Un code qui ne se lance pas (syntaxe, compilation) n'est pas un essai raté.
    const counted = !output.infra && (output.results.length > 0 || !!output.fatal?.startsWith("Délai"));
    const passed = !output.fatal && output.results.length === exercise.testCases.length && output.results.every((r) => r.passed);
    const award = counted ? recordAttempt(user.id, `${module.id}/${exercise.id}`, passed) : null;
    return Response.json({ output, award } satisfies SubmissionReply);
  });
}
