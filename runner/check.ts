// Vérifie que le code des élèves est bien isolé. À lancer sur le serveur avant d'ouvrir le site :
//   docker compose exec runner node runner/check.ts
// Aussi lancé pendant chaque préparation d'image Vercel Sandbox, avec --jetable : la machine est
// détruite après une exécution, donc écrire dans ses dossiers temporaires est sans conséquence.
// Le moindre ✗ doit être corrigé avant d'accueillir du monde.

import { readdirSync, readFileSync } from "node:fs";
import { executeHere } from "../src/lib/server/execute.ts";
import type { RunOutput, TestRunOutput, TraceOutput } from "../src/lib/types.ts";

const disposable = process.argv.includes("--jetable");
let failures = 0;
function report(name: string, ok: boolean, info: unknown = "") {
  if (!ok) failures++;
  console.log(ok ? "✓" : "✗", name, ok ? "" : `→ ${String(info).slice(0, 300)}`);
}

/** Exécute une fonction f() écrite par un « élève » et renvoie son résultat ou son erreur. */
async function python(body: string): Promise<string> {
  const code = `def f():\n${body.trim().split("\n").map((l) => "    " + l).join("\n")}`;
  const out = (await executeHere({ kind: "python-test", code, tests: [{ input: "f()", expectedOutput: "None", isHidden: false }] })) as TestRunOutput;
  return out.fatal ?? out.results[0]?.got ?? out.results[0]?.error ?? "";
}

const java = "public class Main {\n  public static void main(String[] a) {\n    int s = 0;\n    for (int i = 1; i <= 4; i++)\n      s += i;\n    System.out.println(s);\n  }\n}";
const run = (await executeHere({ kind: "java-run", code: java })) as RunOutput;
report("Java s'exécute", run.stdout.trim() === "10", run.error);
const trace = (await executeHere({ kind: "java-trace", code: java })) as TraceOutput;
report("la simulation 3D de Java fonctionne", trace.steps.length > 5, trace.error);
report("Python s'exécute", (await python("return 6 * 7")) === "42");

const uid = Number(await python("import os\nreturn os.getuid()"));
report("utilisateur jetable", uid >= 20000, `uid ${uid}`);
const net = await python('import socket\nsocket.create_connection(("1.1.1.1", 53), 3)\nreturn "connecté"');
report("aucun accès à Internet", !net.includes("connecté"), net);
if (!disposable) {
  const sock = await python(`import socket\ns = socket.socket(socket.AF_UNIX)\ns.connect(${JSON.stringify(process.env.RUNNER_SOCKET ?? "/run/reviscode/runner.sock")})\nreturn "connecté"`);
  report("service d'exécution hors de portée", /PermissionError/.test(sock), sock);
}
for (const dir of disposable ? ["/", "/etc", process.cwd()] : ["/", "/tmp", "/app", "/dev/shm", "/var/tmp", "/run/reviscode"]) {
  const w = await python(`open(${JSON.stringify(dir + "/rc-essai")}, "w").close()\nimport os\nos.remove(${JSON.stringify(dir + "/rc-essai")})\nreturn "écrit"`);
  report(`écriture impossible dans ${dir}`, !w.includes("écrit"), w);
}
const mem = await python('x = bytearray(1500 * 1024 * 1024)\nreturn "alloué"');
report("mémoire limitée", !mem.includes("alloué"), mem);

await python('import subprocess\nsubprocess.Popen(["sleep", "120"], start_new_session=True)\nreturn "lancé"');
const left = (() => {
  try {
    return readdirSync("/proc").filter((p) => /^\d+$/.test(p) && /^Uid:\s+2\d{4}\b/m.test(readFileSync(`/proc/${p}/status`, "utf8")));
  } catch (e) {
    return [(e as Error).message];
  }
})();
report("aucun programme ne survit à son exécution", left.length === 0, left.join(", "));

console.log(failures ? `\n${failures} problème(s) : n'ouvrez pas le site.` : "\nIsolation correcte.");
process.exit(failures ? 1 : 0);
