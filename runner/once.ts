// Exécute une seule demande puis s'arrête. Lancé en root dans une machine Vercel Sandbox jetable
// (src/lib/server/sandbox.ts) ; le code de l'élève, lui, tourne sous un utilisateur sans droits.

import { readFileSync, rmSync } from "node:fs";
import { executeHere, type Execution } from "../src/lib/server/execute.ts";

const file = process.argv[2];
const job = JSON.parse(readFileSync(file, "utf8")) as Execution;
rmSync(file);
process.stdout.write(JSON.stringify(await executeHere(job)));
