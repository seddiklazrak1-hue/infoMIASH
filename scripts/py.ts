// Exécute une fonction du harnais Python avec CPython, dans un dossier temporaire.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { RunOutput, TestCase, TestRunOutput, TraceOutput } from "../src/lib/types.ts";

const HARNESS = path.resolve(import.meta.dirname, "../public/py/harness.py");
const DRIVER = `
import json, sys
sys.setrecursionlimit(3000)
ns = {}
exec(open(${JSON.stringify(HARNESS)}, encoding="utf-8").read(), ns)
req = json.load(sys.stdin)
print(ns[req["fn"]](*req["args"]))
`;

function call<T>(fn: string, ...args: unknown[]): T {
  const dir = mkdtempSync(path.join(tmpdir(), "rc-py-"));
  try {
    const res = spawnSync("python3", ["-I", "-c", DRIVER], { cwd: dir, input: JSON.stringify({ fn, args }), encoding: "utf8", timeout: 60_000, maxBuffer: 64 * 1024 * 1024 });
    if (res.status !== 0) throw new Error(res.stderr || "python3 a échoué");
    return JSON.parse(res.stdout) as T;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

type Files = Record<string, string>;
export const runPy = (code: string, files: Files = {}) => call<RunOutput>("run_script", code, JSON.stringify(files));
export const testPy = (code: string, tests: TestCase[], files: Files = {}) => call<TestRunOutput>("run_tests", code, JSON.stringify(tests), JSON.stringify(files));
export const tracePy = (code: string, test?: TestCase, files: Files = {}) => call<TraceOutput>("run_trace", code, test ? JSON.stringify(test) : "", JSON.stringify(files));
