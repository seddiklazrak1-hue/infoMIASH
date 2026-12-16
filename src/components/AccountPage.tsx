"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, setAccount, useAccount } from "@/lib/account";
import { inputClass } from "./AuthForm";
import { Button } from "./ui";

export function AccountPage({ titles }: { titles: Record<string, string> }) {
  const account = useAccount();
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (account === undefined) return <main className="px-6 py-14 text-center text-sm text-muted">Chargement…</main>;
  if (account === null)
    return (
      <main className="px-6 py-14 text-center text-sm">
        <p className="text-muted">Vous n’êtes pas connecté.</p>
        <Link href="/connexion" className="mt-2 inline-block font-medium text-accent hover:underline">
          Se connecter
        </Link>
      </main>
    );

  async function logout() {
    try {
      await api("/api/compte/deconnexion");
      setAccount(null);
      router.push("/");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function remove(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    try {
      await api("/api/compte", { password: new FormData(e.currentTarget).get("password") }, "DELETE");
      setAccount(null);
      router.push("/");
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const tried = Object.entries(account.exercises).filter(([k]) => titles[k]);
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="min-w-0 truncate text-2xl font-semibold tracking-tight">{account.pseudo}</h1>
        <Button onClick={logout}>Se déconnecter</Button>
      </div>
      <dl className="mt-6 grid grid-cols-3 divide-x divide-border rounded-xl border border-border bg-panel text-center">
        {[
          [account.points, account.points > 1 ? "points" : "point"],
          [account.rank ? `${account.rank}${account.rank === 1 ? "er" : "e"}` : "–", account.rank ? `sur ${account.players}` : "pas encore classé"],
          [account.solved, account.solved > 1 ? "exercices réussis" : "exercice réussi"],
        ].map(([v, label]) => (
          <div key={label} className="px-2 py-4">
            <dd className="text-xl font-semibold tabular-nums">{v}</dd>
            <dt className="text-xs text-muted">{label}</dt>
          </div>
        ))}
      </dl>

      <h2 className="mt-10 text-sm font-semibold">Mes exercices</h2>
      {tried.length ? (
        <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-panel">
          {tried.map(([k, s]) => (
            <li key={k}>
              <Link href={`/modules/${k.replace("/", "/exercices/")}`} className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-elev/50">
                <span className="min-w-0 flex-1 truncate">{titles[k]}</span>
                <span className="text-xs text-muted">
                  {s.points !== null ? (s.points === 5 ? "du premier coup" : "réussi") : s.solutionSeen ? "solution vue" : `${s.failures} essai${s.failures > 1 ? "s" : ""}`}
                </span>
                <span className="w-12 text-right font-medium tabular-nums">{s.points !== null ? `${s.points} pt${s.points > 1 ? "s" : ""}` : "–"}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">Soumettez un premier exercice : vos points s’afficheront ici.</p>
      )}

      <section className="mt-12 border-t border-border pt-6 text-sm">
        {deleting ? (
          <form onSubmit={remove} className="max-w-sm space-y-3">
            <p>Votre compte et vos points seront effacés définitivement. Confirmez avec votre mot de passe :</p>
            <input name="password" type="password" required autoComplete="current-password" className={inputClass} aria-label="Mot de passe" />
            <div className="flex gap-2">
              <Button type="submit" className="border-bad/40 text-bad">
                Supprimer définitivement
              </Button>
              <Button type="button" variant="ghost" onClick={() => setDeleting(false)}>
                Annuler
              </Button>
            </div>
          </form>
        ) : (
          <button className="text-muted hover:text-bad" onClick={() => setDeleting(true)}>
            Supprimer mon compte
          </button>
        )}
        {error && (
          <p role="alert" className="mt-3 text-[13px] text-bad">
            {error}
          </p>
        )}
      </section>
    </main>
  );
}
