import { ACCOUNTS } from "@/lib/features";
import { currentUser } from "@/lib/server/auth";
import { execute, type Execution } from "@/lib/server/execute";
import { exclusive, fail, readBody } from "@/lib/server/http";
import type { TestCase } from "@/lib/types";

export const maxDuration = 90;

function isTest(t: unknown): t is TestCase {
  const x = t as TestCase | null;
  return typeof x?.input === "string" && typeof x.expectedOutput === "string";
}

/** Exécute, teste ou enregistre du code Java pour l'éditeur. N'attribue jamais de points. */
export async function POST(request: Request) {
  const body = await readBody(request);
  if (body instanceof Response) return body;
  const { mode, code } = body;
  if (typeof code !== "string" || code.length > 100_000) return fail(400, "Code manquant ou trop long.");

  let job: Execution;
  if (mode === "test") job = { kind: "java-test", code, tests: Array.isArray(body.tests) ? body.tests.filter(isTest).slice(0, 60) : [] };
  else if (mode === "trace") job = { kind: "java-trace", code, test: isTest(body.test) ? body.test : undefined };
  else job = { kind: "java-run", code, stdin: typeof body.stdin === "string" ? body.stdin : "" };

  const run = async () => {
    try {
      return Response.json(await execute(job));
    } catch (e) {
      console.error("exécution impossible :", e);
      return fail(503, `Exécution Java indisponible : ${(e as Error).message}`);
    }
  };
  // En ligne, faire tourner du Java sur le serveur demande un compte.
  if (!ACCOUNTS) return fail(503, "L'exécution de Java n'est pas disponible sur cette version du site. Les exercices Python fonctionnent normalement.");
  const user = await currentUser();
  if (user) return exclusive(user.id, run);
  if (process.env.NODE_ENV === "production") return fail(401, "Connectez-vous pour exécuter du Java (c'est gratuit).");
  return run();
}
