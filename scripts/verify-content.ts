// Vérifie le contenu pédagogique :
//  - chaque solutionCode passe 100 % de ses tests (Python via CPython + harnais, Java via javac/java) ;
//  - chaque starterCode ne passe PAS tous les tests (sinon l'exercice est vide) ;
//  - chaque exemple interactif et chaque bloc ```python-run / ```java-run s'exécute sans erreur ;
//  - les quiz ont un correctIndex valide ;
//  - cohérence cours ↔ exercices : chaque exercice est cité dans le cours par un lien [..](exo:id),
//    et chaque lien exo: du cours pointe vers un exercice existant du module.
//  - la simulation 3D rejoue chaque corrigé jusqu'au résultat, et ses enregistrements sont à jour.
// Usage : npm run verify:content [-- filtre]

import { readFileSync } from "node:fs";
import path from "node:path";
import { modules } from "../src/content/index.ts";
import { runJava, testJava, traceJava } from "../src/lib/java/engine.ts";
import { isVizId } from "../src/lib/viz/registry.ts";
import { analyse } from "../src/lib/viz/memory.ts";
import { MEMORY_EXAMPLES } from "../src/lib/viz/memory-examples.ts";
import type { TestRunOutput } from "../src/lib/types.ts";
import { runPy, testPy, tracePy } from "./py.ts";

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
    const out = lang === "python" ? runPy(code) : await runJava(code);
    if (!out.ok) fail(`exemple ${i}`, out.error ?? "?");
  }

  for (const [, id] of mod.lesson.summaryMarkdown.matchAll(/```viz\n([\w-]+)\n```/g)) {
    checks++;
    if (!isVizId(id)) fail("animation 3D", `identifiant inconnu : ${id}`);
  }

  checks++;
  const cites = new Set([...mod.lesson.summaryMarkdown.matchAll(/\]\(exo:([\w-]+)\)/g)].map((m) => m[1]));
  const exoIds = new Set(mod.exercises.map((e) => e.id));
  const orphelins = mod.exercises.filter((e) => !cites.has(e.id)).map((e) => e.id);
  const casses = [...cites].filter((c) => !exoIds.has(c));
  if (orphelins.length) fail("cours ↔ exercices", `exercices jamais cités dans le cours : ${orphelins.join(", ")}`);
  if (casses.length) fail("cours ↔ exercices", `liens exo: vers des exercices inexistants : ${casses.join(", ")}`);

  const ids = new Set<string>();
  for (const ex of mod.exercises) {
    checks++;
    if (ids.has(ex.id)) fail(ex.id, "id dupliqué");
    ids.add(ex.id);
    if (ex.testCases.filter((t) => !t.isHidden).length === 0) fail(ex.id, "aucun test visible");
    if (ex.testCases.filter((t) => t.isHidden).length === 0) fail(ex.id, "aucun test caché");

    const sol: TestRunOutput =
      lang === "python" ? testPy(ex.solutionCode, ex.testCases, ex.setupFiles) : await testJava(ex.solutionCode, ex.testCases);
    const ok = !sol.fatal && sol.results.length === ex.testCases.length && sol.results.every((r) => r.passed);
    if (!ok) fail(`${ex.id} : la solution échoue`, describe(sol));

    const start: TestRunOutput =
      lang === "python" ? testPy(ex.starterCode, ex.testCases, ex.setupFiles) : await testJava(ex.starterCode, ex.testCases);
    const startOk = !start.fatal && start.results.length > 0 && start.results.every((r) => r.passed);
    if (startOk) fail(`${ex.id} : le squelette passe déjà tous les tests`, "");

    // La simulation 3D doit pouvoir rejouer chaque exercice jusqu'au résultat.
    checks++;
    const trace = lang === "python" ? tracePy(ex.solutionCode, ex.testCases[0], ex.setupFiles) : await traceJava(ex.solutionCode, ex.testCases[0]);
    const r = sol.results[0];
    const mem = analyse(trace, ex.solutionCode, lang, { expected: r.expected, got: r.got, passed: r.passed });
    const expectsError = /^(raises|throws) /.test(ex.testCases[0].expectedOutput);
    if (!mem.steps.length || mem.bad.size || (!expectsError && (trace.error || (!trace.stopped && trace.steps.at(-1)?.ev !== "end")))) fail(`${ex.id} : simulation 3D`, trace.error ?? `${mem.steps.length} étapes, dernière : ${trace.steps.at(-1)?.ev}`);

    if (ok) console.log(green(`  ✓ ${ex.id}`) + dim(` (${ex.testCases.length} tests, ${sol.totalMs.toFixed(0)} ms)`));
  }
}

checks++;
const saved = JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../src/lib/viz/memory-traces.json"), "utf8"));
for (const e of MEMORY_EXAMPLES)
  if (JSON.stringify(saved[e.id]) !== JSON.stringify(tracePy(e.code))) fail(`scène mutabilité : ${e.id}`, "enregistrement périmé : lancez npm run build:traces");

console.log(`\n${failures === 0 ? green("Tout est vert") : red(`${failures} problème(s)`)} — ${checks} vérifications.`);
process.exit(failures === 0 ? 0 : 1);
