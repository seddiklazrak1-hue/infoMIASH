import { ACCOUNTS } from "./lib/features";

/** Au démarrage du serveur : sauvegarde quotidienne de la base. */
export async function register() {
  if (!ACCOUNTS || process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  const { backup } = await import("./lib/server/db");
  const run = () => {
    try {
      backup();
    } catch (e) {
      console.error("sauvegarde impossible :", e);
    }
  };
  run();
  setInterval(run, 6 * 3_600_000).unref();
}
