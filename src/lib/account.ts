"use client";

import { useSyncExternalStore } from "react";
import { ACCOUNTS } from "./features";
import type { Account } from "./points";

// Compte connecté, partagé par toute l'interface. undefined : pas encore chargé, ou comptes coupés ; null : visiteur.

let account: Account | null | undefined;
let loading = false;
const listeners = new Set<() => void>();

export function setAccount(next: Account | null) {
  account = next;
  listeners.forEach((l) => l());
}

export async function refreshAccount() {
  if (loading) return;
  loading = true;
  try {
    const res = await fetch("/api/compte");
    if (res.ok) setAccount(await res.json());
    else if (account === undefined) setAccount(null);
  } catch {
    if (account === undefined) setAccount(null);
  } finally {
    loading = false;
  }
}

export function useAccount(): Account | null | undefined {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      if (ACCOUNTS && account === undefined) refreshAccount();
      return () => listeners.delete(l);
    },
    () => account,
    () => undefined,
  );
}

/** Appel JSON au serveur ; lève une erreur lisible en français. */
export async function api<T>(url: string, body: object = {}, method = "POST"): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error("Serveur injoignable : vérifiez votre connexion.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? `Erreur du serveur (${res.status}).`);
  return data as T;
}
