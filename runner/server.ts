// Service d'exécution isolé. Lancé dans son propre conteneur, sans réseau (voir compose.yaml) ;
// il n'est joignable que par la socket Unix partagée avec le site.

import { chmodSync, chownSync, mkdirSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { executeHere, type Execution } from "../src/lib/server/execute.ts";

const SOCKET = process.env.RUNNER_SOCKET ?? "/run/reviscode/runner.sock";
/** Groupe du site : seul lui (et root) peut ouvrir la socket, pas le code des élèves. */
const WEB_GID = Number(process.env.WEB_GID) || null;
const MAX_BODY = 2_000_000;

const server = createServer((req, res) => {
  const reply = (status: number, data: unknown) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(data));
  const chunks: Buffer[] = [];
  let size = 0;
  req.on("data", (d: Buffer) => {
    size += d.length;
    if (size > MAX_BODY) req.destroy();
    else chunks.push(d);
  });
  req.on("end", async () => {
    try {
      const out = await executeHere(JSON.parse(Buffer.concat(chunks).toString("utf8")) as Execution);
      if (!out) return reply(400, { error: "demande inconnue" });
      reply(200, out);
    } catch (e) {
      reply(500, { error: (e as Error).message });
    }
  });
});

mkdirSync(path.dirname(SOCKET), { recursive: true });
rmSync(SOCKET, { force: true });
server.listen(SOCKET, () => {
  if (WEB_GID) {
    chownSync(path.dirname(SOCKET), 0, WEB_GID);
    chmodSync(path.dirname(SOCKET), 0o710);
    chownSync(SOCKET, 0, WEB_GID);
  }
  chmodSync(SOCKET, 0o660);
  console.log(`runner prêt : ${SOCKET}`);
});
for (const s of ["SIGTERM", "SIGINT"] as const) process.on(s, () => process.exit(0));
