"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, setAccount } from "@/lib/account";
import type { Account } from "@/lib/points";
import { Button } from "./ui";

export const inputClass = "h-10 w-full rounded-md border border-border bg-elev px-3 text-sm outline-none focus:border-accent";

export function AuthForm({ mode }: { mode: "inscription" | "connexion" }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signup = mode === "inscription";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      setAccount(await api<Account>(`/api/compte/${mode}`, { pseudo: data.get("pseudo"), password: data.get("password") }));
      router.push(signup ? "/" : "/classement");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-sm px-6 py-14">
      <h1 className="text-xl font-semibold tracking-tight">{signup ? "Créer un compte" : "Se connecter"}</h1>
      <p className="mt-1.5 text-sm text-muted">
        {signup ? "Gagnez des points à chaque exercice réussi et grimpez au classement." : "Retrouvez vos points et votre place au classement."}
      </p>
      <form onSubmit={submit} className="mt-7 space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium">Pseudo</span>
          <input name="pseudo" className={inputClass} autoComplete="username" autoCapitalize="none" spellCheck={false} required minLength={signup ? 3 : 1} maxLength={20} />
          {signup && <span className="mt-1.5 block text-xs text-muted">Visible par tous dans le classement. Évitez votre vrai nom.</span>}
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium">Mot de passe</span>
          <input name="password" type="password" className={inputClass} autoComplete={signup ? "new-password" : "current-password"} required minLength={signup ? 8 : 1} maxLength={200} />
          {signup && <span className="mt-1.5 block text-xs text-muted">8 caractères minimum. Aucun e-mail n’est demandé : notez-le bien.</span>}
        </label>
        {error && (
          <p role="alert" className="rounded-md border border-bad/30 bg-bad/10 px-3 py-2 text-[13px] text-bad">
            {error}
          </p>
        )}
        <Button type="submit" variant="primary" className="h-10 w-full justify-center" disabled={busy}>
          {busy ? "Un instant…" : signup ? "Créer mon compte" : "Se connecter"}
        </Button>
      </form>
      <p className="mt-5 text-[13px] text-muted">
        {signup ? "Déjà inscrit ? " : "Pas encore de compte ? "}
        <Link href={signup ? "/connexion" : "/inscription"} className="font-medium text-accent hover:underline">
          {signup ? "Se connecter" : "Créer un compte"}
        </Link>
      </p>
      <p className="mt-2 text-xs text-muted">
        {signup ? (
          <Link href="/confidentialite" className="hover:underline">
            Ce que nous conservons sur vous
          </Link>
        ) : (
          "Mot de passe oublié ? Demandez-en un nouveau à la personne qui gère le site."
        )}
      </p>
    </main>
  );
}
