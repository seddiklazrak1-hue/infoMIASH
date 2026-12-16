// Exécution dans une machine jetable Vercel Sandbox : une par demande, sans réseau, détruite ensuite.
// Elle démarre d'une image préparée pendant le déploiement (scripts/prepare-sandbox.ts).

import { after } from "next/server";
import type { Execution } from "./execute";

/** Réglages de runner/once.ts et runner/check.ts dans la machine. */
export const SANDBOX_ENV = { SANDBOX_UID_BASE: "20000", RUN_SLOTS: "1", JAVA_RUNNER: "local", TMPDIR: "/opt/reviscode/tmp" };
export const SANDBOX_DIR = "/opt/reviscode";

export async function viaSandbox(snapshotId: string, e: Execution): Promise<unknown> {
  const { Sandbox } = await import("@vercel/sandbox");
  let sandbox;
  try {
    sandbox = await Sandbox.create({
      source: { type: "snapshot", snapshotId },
      persistent: false,
      networkPolicy: "deny-all",
      resources: { vcpus: 1 }, // le quota gratuit compte aussi les processeurs démarrés par minute
      timeout: 60_000,
    });
  } catch (err) {
    console.error("Vercel Sandbox :", err);
    const status = (err as { response?: { status?: number } }).response?.status;
    if (status === 402) throw new Error("le quota gratuit du mois est épuisé.");
    if (status === 429) throw new Error("trop de demandes en même temps : réessayez dans une minute.");
    throw new Error("le service d'exécution n'a pas démarré : réessayez.");
  }
  after(() => sandbox.stop().catch(() => {})); // sans faire attendre l'élève
  await sandbox.writeFiles([{ path: "/tmp/job.json", content: JSON.stringify(e) }]);
  const r = await sandbox.runCommand({ cmd: "node", args: ["runner/once.ts", "/tmp/job.json"], cwd: SANDBOX_DIR, env: SANDBOX_ENV, sudo: true, timeoutMs: 50_000 });
  if (r.exitCode !== 0) {
    console.error("runner/once.ts :", r.exitCode, await r.stderr());
    throw new Error("l'exécution a été interrompue : réessayez.");
  }
  return JSON.parse(await r.stdout());
}
