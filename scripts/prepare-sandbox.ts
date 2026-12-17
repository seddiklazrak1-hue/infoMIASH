// Pendant le déploiement sur Vercel : prépare l'image de la machine qui exécute le code des élèves
// (JDK, Python, harnais), vérifie son isolation, et note son identifiant dans .sandbox-snapshot.
// L'image est réutilisée tant que les fichiers ci-dessous ne changent pas, et refaite chaque mois
// pour recevoir les mises à jour de sécurité.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, ".sandbox-snapshot");
const DIR = "/opt/reviscode"; // = SANDBOX_DIR (src/lib/server/sandbox.ts)
const ENV = { SANDBOX_UID_BASE: "20000", RUN_SLOTS: "1", JAVA_RUNNER: "local", TMPDIR: `${DIR}/tmp` }; // = SANDBOX_ENV
const PREFIX = "reviscode-runner-";
const PACKAGES = ["openjdk-21-jdk-headless", "python3"];
const KEPT = 2;

rmSync(OUT, { force: true });
if (!process.env.VERCEL) {
  console.log("prepare-sandbox : hors de Vercel, rien à faire.");
  process.exit(0);
}
if (!process.env.TURSO_DATABASE_URL) {
  console.log("prepare-sandbox : pas de base de données (TURSO_DATABASE_URL). Le site est construit sans comptes ni classement.");
  process.exit(0);
}

const list = (dir: string) => readdirSync(path.join(ROOT, dir)).filter((f) => /\.(ts|py)$/.test(f)).map((f) => `${dir}/${f}`);
const files = [...list("runner"), ...list("src/lib/java"), ...list("src/lib/python"), "src/lib/server/execute.ts", "src/lib/server/process.ts", "src/lib/types.ts", "public/py/harness.py"]
  .sort()
  .map((f) => ({ path: f, content: readFileSync(path.join(ROOT, f), "utf8") }));
files.push({ path: "package.json", content: '{"type":"module"}' });

const month = new Date().toISOString().slice(0, 7);
const hash = createHash("sha256").update(JSON.stringify([month, PACKAGES, ENV, files])).digest("hex").slice(0, 12);
const name = PREFIX + hash;

const { Sandbox, Snapshot } = await import("@vercel/sandbox");

async function existing(): Promise<string | undefined> {
  const { snapshots } = await Snapshot.list({ name, limit: 10 });
  return snapshots.find((s) => s.status === "created")?.id;
}

async function build(): Promise<string> {
  // Reste d'un déploiement interrompu avant la fin.
  await Sandbox.get({ name, resume: false }).then((s) => s.delete()).catch(() => {});
  const box = await Sandbox.create({ name, image: "vercel/sandbox/node:24", persistent: false, timeout: 600_000, resources: { vcpus: 2 } });
  // Commande détachée, sortie diffusée en direct dans le journal de build, arrêt forcé après `limit` ms :
  // un blocage doit faire échouer le déploiement avec des explications, pas le laisser tourner.
  const sh = async (label: string, script: string, env: Record<string, string> = {}, limit = 240_000) => {
    console.log(`prepare-sandbox : ${label}…`);
    const cmd = await box.runCommand({ cmd: "bash", args: ["-c", script], sudo: true, env, detached: true });
    const stop = new AbortController();
    const timer = setTimeout(() => { console.log(`prepare-sandbox : ${label} dépasse ${limit / 1000} s, arrêt.`); stop.abort(); cmd.kill("SIGKILL").catch(() => {}); }, limit);
    let out = "";
    try {
      for await (const line of cmd.logs({ signal: stop.signal })) {
        out += line.data;
        if (label !== "installation de Java et Python") process.stdout.write(line.data);
      }
    } catch {
      /* interrompu par le délai */
    }
    const r = await cmd.wait({ signal: AbortSignal.timeout(20_000) }).catch(() => undefined);
    clearTimeout(timer);
    if (!r || r.exitCode !== 0) throw new Error(`${label} a échoué (code ${r?.exitCode ?? "inconnu"}) :\n${out.slice(-4000)}`);
    return out;
  };
  try {
    await sh("installation de Java et Python", `apt-get update -q && DEBIAN_FRONTEND=noninteractive apt-get install -yq --no-install-recommends ${PACKAGES.join(" ")} && rm -rf /var/lib/apt/lists/*`);
    await box.writeFiles(files.map((f) => ({ path: `/tmp/rc/${f.path}`, content: f.content })));
    await sh("copie du harnais", `mkdir -p ${DIR} && cp -r /tmp/rc/. ${DIR}/ && mkdir -p ${DIR}/tmp && chown -R root:root ${DIR} && chmod -R go-w,a+rX ${DIR} && rm -rf /tmp/rc`);
    await box.update({ networkPolicy: "deny-all" });
    await sh("contrôle de l'isolation", `cd ${DIR} && node runner/check.ts --jetable 2>&1`, ENV, 270_000);
    const snapshot = await box.snapshot({ expiration: 0 });
    return snapshot.snapshotId;
  } catch (e) {
    await box.delete({ deleteOrphanSnapshots: true }).catch(() => {});
    throw e;
  }
}

/** Le stockage gratuit est limité : on ne garde que les dernières images. */
async function clean(current: string) {
  const { sandboxes } = await Sandbox.list({ namePrefix: PREFIX, sortBy: "name", limit: 50 });
  const old = sandboxes.filter((s) => s.name !== current).sort((a, b) => b.createdAt - a.createdAt).slice(KEPT - 1);
  for (const s of old) {
    await Sandbox.get({ name: s.name, resume: false }).then((x) => x.delete({ deleteOrphanSnapshots: true }));
    console.log(`prepare-sandbox : ancienne image supprimée (${s.name}).`);
  }
}

const found = await existing();
const id = found ?? (await build());
console.log(`prepare-sandbox : image ${found ? "réutilisée" : "créée"} (${name}).`);
writeFileSync(OUT, id);
await clean(name).catch((e) => console.warn("prepare-sandbox : ménage impossible :", (e as Error).message));
