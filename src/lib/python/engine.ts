// Correction Python côté serveur (CPython), avec le même harnais que le navigateur.

import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { exec, withJob } from "../server/process.ts";
import type { TestCase, TestRunOutput } from "../types.ts";

const TIMEOUT = 12_000;

const DRIVER = `
import json, sys
sys.setrecursionlimit(3000)
req = json.load(sys.stdin)
out, mark = sys.stdout, req.pop("mark")
ns = {}
exec(req.pop("harness"), ns)
res = ns["run_tests"](*req["args"])
out.write("\\n" + mark + res + "\\n")
out.flush()
`;

export async function testPythonServer(code: string, tests: TestCase[], files: Record<string, string> = {}): Promise<TestRunOutput> {
  const harness = await readFile(path.join(/*turbopackIgnore: true*/ process.cwd(), "public/py/harness.py"), "utf8");
  const mark = randomUUID();
  const r = await withJob((job) =>
    exec("python3", ["-I", "-c", DRIVER], job, TIMEOUT, {
      stdin: JSON.stringify({ mark, harness, args: [code, JSON.stringify(tests), JSON.stringify(files)] }),
      memoryKb: 600_000,
    }),
  );
  if (r.timedOut) return { fatal: `Délai de ${TIMEOUT / 1000} s dépassé (boucle infinie ?).`, results: [], totalMs: Math.round(r.ms) };
  const line = r.stdout.split("\n").find((l) => l.startsWith(mark));
  if (line) {
    try {
      return JSON.parse(line.slice(mark.length)) as TestRunOutput;
    } catch {
      /* sortie tronquée */
    }
  }
  const missing = /ENOENT/.test(r.stderr);
  return { fatal: r.stderr.trim().split("\n").at(-1) || "Le programme s'est arrêté avant la fin des tests.", results: [], totalMs: Math.round(r.ms), infra: missing };
}
