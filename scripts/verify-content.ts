// Vérifie le contenu pédagogique :
//  - chaque solutionCode passe 100 % de ses tests (Python via CPython + harnais, Java via javac/java) ;
//  - chaque starterCode ne passe PAS tous les tests (sinon l'exercice est vide) ;
//  - chaque exemple interactif et chaque bloc ```python-run / ```java-run s'exécute sans erreur ;
//  - les quiz ont un correctIndex valide.
// Usage : npm run verify:content [-- filtre]

import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { modules } from "../src/content/index.ts";
import { runJava, testJava } from "../src/lib/java/engine.ts";
import type { TestCase, TestRunOutput } from "../src/lib/types.ts";

const HARNESS = path.resolve(import.meta.dirname, "../public/py/harness.py");
const PY_DRIVER = `
import json, sys
sys.setrecursionlimit(3000)
ns = {}
exec(open(${JSON.stringify(HARNESS)}, encoding="utf-8").read(), ns)
req = json.load(sys.stdin)
if req["mode"] == "test":
    print(ns["run_tests"](req["code"], json.dumps(req["tests"]), json.dumps(req["files"])))
else:
    print(ns["run_script"](req["code"], json.dumps(req["files"])))
`;

function py(mode: "test" | "run", code: string, tests: TestCase[] = [], files: Record<string, string> = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), "rc-verify-"));
  try {
    const res = spawnSync("python3", ["-I", "-c", PY_DRIVER], {
      cwd: dir,
      input: JSON.stringify({ mode, code, tests, files }),
      encoding: "utf8",
      timeout: 60_000,
    });
    if (res.status !== 0) throw new Error(res.stderr || "python3 a échoué");
    return JSON.parse(res.stdout);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const filter = process.argv[2];
let failures = 0;
let checks = 0;
const red = (s: string) => `\x1b[31m${s}\x1b[0m`;
const green = (s: string) => `\x1b[32m${s}\x1b[0m`;
const dim = (s: string) => `\x1b[2m${s}\x1b[0m`;

function fail(where: string, msg: string) {
  failures++;
  console.log(red(`  ✗ ${where}`));
  console.log(dim(msg.split("\n").map((l) => "      " + l).join("\n")));
}

function describe(out: TestRunOutput): string {
  if (out.fatal) return out.fatal;
  return out.results
    .filter((r) => !r.passed)
    .map((r) => `#${r.index} ${r.input}\n  attendu: ${r.expected}\n  obtenu:  ${r.got}\n  erreur:  ${r.error ?? "-"}`)
    .join("\n");
}

const runBlocks = (md: string, lang: string) =>
  [...md.matchAll(new RegExp("```" + lang + "-run\\n([\\s\\S]*?)```", "g"))].map((m) => m[1]);

for (const mod of modules) {
  if (filter && !mod.id.includes(filter)) continue;
  console.log(`\n${mod.language.toUpperCase()} ${mod.chapterNumber} — ${mod.title} (${mod.exercises.length} exercices)`);
  const lang = mod.language;

  mod.lesson.quickQuiz.forEach((q, i) => {
    checks++;
    if (q.correctIndex < 0 || q.correctIndex >= q.options.length) fail(`quiz ${i + 1}`, "correctIndex hors limites");
  });

  const snippets = [mod.lesson.interactiveExampleCode, ...runBlocks(mod.lesson.summaryMarkdown, lang)];
  for (const [i, code] of snippets.entries()) {
    checks++;
    const out = lang === "python" ? py("run", code) : await runJava(code);
    if (!out.ok) fail(`exemple ${i}`, out.error ?? "?");
  }

  const ids = new Set<string>();
  for (const ex of mod.exercises) {
    checks++;
    if (ids.has(ex.id)) fail(ex.id, "id dupliqué");
    ids.add(ex.id);
    if (ex.testCases.filter((t) => !t.isHidden).length === 0) fail(ex.id, "aucun test visible");
    if (ex.testCases.filter((t) => t.isHidden).length === 0) fail(ex.id, "aucun test caché");

    const sol: TestRunOutput =
      lang === "python" ? py("test", ex.solutionCode, ex.testCases, ex.setupFiles) : await testJava(ex.solutionCode, ex.testCases);
    const ok = !sol.fatal && sol.results.length === ex.testCases.length && sol.results.every((r) => r.passed);
    if (!ok) fail(`${ex.id} : la solution échoue`, describe(sol));

    const start: TestRunOutput =
      lang === "python" ? py("test", ex.starterCode, ex.testCases, ex.setupFiles) : await testJava(ex.starterCode, ex.testCases);
    const startOk = !start.fatal && start.results.length > 0 && start.results.every((r) => r.passed);
    if (startOk) fail(`${ex.id} : le squelette passe déjà tous les tests`, "");

    if (ok) console.log(green(`  ✓ ${ex.id}`) + dim(` (${ex.testCases.length} tests, ${sol.totalMs.toFixed(0)} ms)`));
  }
}

console.log(`\n${failures === 0 ? green("Tout est vert") : red(`${failures} problème(s)`)} — ${checks} vérifications.`);
process.exit(failures === 0 ? 0 : 1);
