/**
 * Comptes, points et classement. Coupés quand l'hébergeur n'a pas
 * ce qu'il faut (voir next.config.ts) : une base de données et une machine isolée pour exécuter le code.
 */
export const ACCOUNTS = process.env.NEXT_PUBLIC_ACCOUNTS !== "0";
