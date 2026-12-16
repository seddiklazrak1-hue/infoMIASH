// Enregistre l'exécution des exemples de la scène « Références et mutabilité ».
// Usage : npm run build:traces
import { writeFileSync } from "node:fs";
import path from "node:path";
import { MEMORY_EXAMPLES } from "../src/lib/viz/memory-examples.ts";
import { tracePy } from "./py.ts";

const traces = Object.fromEntries(MEMORY_EXAMPLES.map((e) => [e.id, tracePy(e.code)]));
writeFileSync(path.resolve(import.meta.dirname, "../src/lib/viz/memory-traces.json"), JSON.stringify(traces) + "\n");
console.log("memory-traces.json :", Object.entries(traces).map(([k, t]) => `${k} ${t.steps.length} étapes`).join(", "));
