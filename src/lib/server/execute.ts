// Toutes les exécutions de code passent par ici.
//  - sur Vercel : dans une machine jetable (SANDBOX_SNAPSHOT, voir sandbox.ts) ;
//  - sur un serveur : dans le conteneur isolé « runner », par une socket Unix (RUNNER_SOCKET) ;
//  - en local : lancées directement sur la machine de développement.

import { request } from "node:http";
import { runJava, testJava, traceJava } from "../java/engine.ts";
import { testPythonServer } from "../python/engine.ts";
import type { RunOutput, TestCase, TestRunOutput, TraceOutput } from "../types.ts";

export type Execution =
  | { kind: "java-run"; code: string; stdin?: string }
  | { kind: "java-test"; code: string; tests: TestCase[] }
  | { kind: "java-trace"; code: string; test?: TestCase }
  | { kind: "python-test"; code: string; tests: TestCase[]; files?: Record<string, string> };

type Output<K extends Execution["kind"]> = K extends "java-run" ? RunOutput : K extends "java-trace" ? TraceOutput : TestRunOutput;

export function executeHere(e: Execution): Promise<RunOutput | TestRunOutput | TraceOutput> {
  switch (e.kind) {
    case "java-run":
      return runJava(e.code, e.stdin ?? "");
    case "java-test":
      return testJava(e.code, e.tests);
    case "java-trace":
      return traceJava(e.code, e.test);
    case "python-test":
      return testPythonServer(e.code, e.tests, e.files);
  }
}

function viaSocket(socketPath: string, e: Execution): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const req = request({ socketPath, path: "/", method: "POST", timeout: 90_000 }, (res) => {
      let body = "";
      res.setEncoding("utf8").on("data", (d) => (body += d));
      res.on("error", reject);
      res.on("end", () => {
        try {
          const data = JSON.parse(body);
          if (res.statusCode === 200) resolve(data);
          else reject(new Error(data.error));
        } catch {
          reject(new Error("réponse illisible"));
        }
      });
    });
    req.on("timeout", () => req.destroy(new Error("délai dépassé")));
    req.on("error", reject);
    req.end(JSON.stringify(e));
  });
}

export async function execute<E extends Execution>(e: E): Promise<Output<E["kind"]>> {
  const snapshot = process.env.SANDBOX_SNAPSHOT; // fixé à la construction (next.config.ts)
  if (snapshot) {
    const { viaSandbox } = await import("./sandbox.ts");
    return (await viaSandbox(snapshot, e)) as Output<E["kind"]>;
  }
  const socket = process.env.RUNNER_SOCKET;
  if (!socket && process.env.NODE_ENV === "production" && process.env.ALLOW_UNSAFE_RUNNER !== "1")
    throw new Error("Aucun service d'exécution isolé n'est configuré (SANDBOX_SNAPSHOT ou RUNNER_SOCKET).");
  return (await (socket ? viaSocket(socket, e) : executeHere(e))) as Output<E["kind"]>;
}
