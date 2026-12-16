import { lock, tooMany, unlock } from "./db";

// Outils communs aux routes : origine, lecture du corps, limites de fréquence.

export const fail = (status: number, error: string) => Response.json({ error }, { status });

const MAX_BODY = 400_000;

/** Lit un corps JSON venant du site lui-même ; sinon renvoie la réponse d'erreur. */
export async function readBody(request: Request): Promise<Record<string, unknown> | Response> {
  const origin = request.headers.get("origin");
  // L'hébergeur peut placer le nom public dans x-forwarded-host ; un autre site ne peut pas l'ajouter sans accord CORS.
  const hosts = [request.headers.get("host"), request.headers.get("x-forwarded-host")];
  if (!origin || !URL.canParse(origin) || !hosts.includes(new URL(origin).host)) return fail(403, "Requête refusée : origine inconnue.");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return fail(413, "Requête trop longue.");
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return fail(413, "Requête trop longue.");
    const body = JSON.parse(text);
    if (body && typeof body === "object" && !Array.isArray(body)) return body;
  } catch {
    /* ci-dessous */
  }
  return fail(400, "Requête illisible.");
}

/** Adresse ajoutée par le proxy (Caddy) ; la dernière est la seule fiable. */
export const clientIp = (request: Request) => request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "local";

/** Une seule exécution à la fois par compte, pour qu'un élève ne bloque pas les autres ni n'épuise le quota commun. */
export async function exclusive(userId: number, fn: () => Promise<Response>): Promise<Response> {
  const key = `exec:${userId}`;
  if (!(await lock(key, 90_000))) return fail(429, "Une exécution est déjà en cours : attendez son résultat.");
  try {
    if (await tooMany(`${key}:minute`, 20, 60_000)) return fail(429, "Trop d'exécutions en une minute : faites une petite pause.");
    if (await tooMany(`${key}:jour`, 100, 86_400_000)) return fail(429, "Vous avez atteint la limite d'exécutions de la journée : revenez demain.");
    return await fn();
  } finally {
    await unlock(key);
  }
}
