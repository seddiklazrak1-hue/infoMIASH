/**
 * Comptes, points et classement. Coupés sur Vercel et Netlify (voir next.config.ts) :
 * ils demandent un disque permanent pour la base et un service d'exécution, absents de ces hébergeurs.
 */
export const ACCOUNTS = process.env.NEXT_PUBLIC_ACCOUNTS !== "0";
