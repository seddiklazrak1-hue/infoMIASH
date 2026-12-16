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

const hits = new Map<string, number[]>();

/** Vrai si `key` a déjà atteint `max` passages pendant la fenêtre. */
export function tooMany(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  if (hits.size > 10_000) for (const [k, v] of hits) if (v.at(-1)! < now - 3_600_000) hits.delete(k);
  const recent = (hits.get(key) ?? []).filter((t) => t > now - windowMs);
  if (recent.length >= max) return true;
  recent.push(now);
  hits.set(key, recent);
  return false;
}

const busy = new Set<number>();

/** Une seule exécution à la fois par compte, pour qu'un élève ne bloque pas les autres. */
export async function exclusive(userId: number, fn: () => Promise<Response>): Promise<Response> {
  if (busy.has(userId)) return fail(429, "Une exécution est déjà en cours : attendez son résultat.");
  if (tooMany(`exec:${userId}`, 40, 60_000)) return fail(429, "Trop d'exécutions en une minute : faites une petite pause.");
  busy.add(userId);
  try {
    return await fn();
  } finally {
    busy.delete(userId);
  }
}
