import { Crown } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cx } from "@/components/ui";
import { ACCOUNTS } from "@/lib/features";
import { SCALE } from "@/lib/points";
import { currentUser } from "@/lib/server/auth";
import { players, ranking, type Row, rowOf } from "@/lib/server/db";

export const metadata = { title: "Classement · Révis'Code" };

const WEEK = 7 * 86_400_000;
const pts = (n: number) => `${n} pt${n > 1 ? "s" : ""}`;

// Ordre d'affichage du podium : 2e, 1er, 3e.
const STEPS = [
  { i: 1, height: "h-20", delay: "120ms" },
  { i: 0, height: "h-32", delay: "240ms" },
  { i: 2, height: "h-14", delay: "0ms" },
];

export default async function LeaderboardPage({ searchParams }: PageProps<"/classement">) {
  if (!ACCOUNTS) notFound();
  const week = (await searchParams).periode === "semaine";
  const user = await currentUser();
  const since = week ? new Date().getTime() - WEEK : 0;
  const [rows, count, me] = await Promise.all([ranking(since), players(since), user ? rowOf(user.id, since) : undefined]);
  const rest = rows.slice(3);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Classement</h1>
          <p className="mt-1 text-sm text-muted">
            {count ? `${count} étudiant${count > 1 ? "s" : ""} classé${count > 1 ? "s" : ""}` : "Personne pour l’instant"}
          </p>
        </div>
        <nav className="flex rounded-lg border border-border bg-elev p-0.5 text-[13px]" aria-label="Période">
          {[
            ["/classement", "Depuis le début", !week],
            ["/classement?periode=semaine", "7 derniers jours", week],
          ].map(([href, label, on]) => (
            <Link key={href as string} href={href as string} aria-current={on ? "page" : undefined} className={cx("rounded-md px-3 py-1.5", on ? "bg-panel font-medium shadow-sm" : "text-muted hover:text-fg")}>
              {label}
            </Link>
          ))}
        </nav>
      </div>

      {rows.length === 0 ? (
        <div className="mt-8 rounded-xl border border-border bg-panel px-6 py-14 text-center">
          <p className="font-medium">La première place est libre.</p>
          <p className="mt-1 text-sm text-muted">Réussissez un exercice du premier coup pour la prendre avec 5 points.</p>
          <Link href="/" className="mt-5 inline-flex h-9 items-center rounded-md bg-accent px-4 text-[13px] font-medium text-accent-fg hover:opacity-90">
            Choisir un exercice
          </Link>
        </div>
      ) : (
        <>
          <ol className="mt-10 grid grid-cols-3 items-end gap-2 sm:gap-3" aria-label="Podium">
            {STEPS.map(({ i, height, delay }) => {
              const r = rows[i];
              if (!r) return <li key={i} aria-hidden />;
              return (
                <li key={i} className="podium-rise min-w-0 text-center" style={{ animationDelay: delay }}>
                  {i === 0 && <Crown size={26} className="mx-auto mb-1 text-warn" aria-hidden />}
                  <p className={cx("truncate px-1 font-medium", i === 0 ? "text-base" : "text-sm", r.id === user?.id && "text-accent")}>{r.pseudo}</p>
                  <p className="mb-2 text-[13px] tabular-nums text-muted">{pts(r.points)}</p>
                  <div className={cx("flex items-start justify-center rounded-t-xl border border-b-0 pt-3 text-xl font-semibold", height, i === 0 ? "border-warn/40 bg-warn/15 text-warn" : "border-border bg-elev text-muted")}>
                    {i + 1}
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="overflow-hidden rounded-b-xl border border-border bg-panel">
            {rest.length > 0 ? (
              <ol className="divide-y divide-border">
                {rest.map((r) => (
                  <Line key={r.id} r={r} me={r.id === user?.id} />
                ))}
              </ol>
            ) : (
              <p className="px-4 py-5 text-center text-[13px] text-muted">Il reste de la place juste derrière.</p>
            )}
            {me && me.rank > rows.length && (
              <div className="border-t-4 border-double border-border">
                <Line r={me} me />
              </div>
            )}
          </div>
        </>
      )}

      {!user && (
        <p className="mt-5 text-sm">
          <Link href="/inscription" className="font-medium text-accent hover:underline">
            Créer un compte
          </Link>{" "}
          <span className="text-muted">pour entrer dans le classement.</span>
        </p>
      )}
      {user && !me && rows.length > 0 && <p className="mt-5 text-sm text-muted">Vous n’avez pas encore de points{week ? " cette semaine" : ""} : réussissez un exercice pour apparaître ici.</p>}

      <section className="mt-12">
        <h2 className="text-sm font-semibold">Comment gagner des points</h2>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center sm:gap-3">
          {SCALE.map((n, i) => (
            <div key={n} className="rounded-lg border border-border bg-panel px-2 py-3">
              <dd className="text-lg font-semibold tabular-nums">{n}</dd>
              <dt className="text-xs text-muted">{["au premier essai", "au deuxième essai", "ensuite"][i]}</dt>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-[13px] leading-relaxed text-muted">
          Seul le bouton « Soumettre » compte comme un essai : « Exécuter les exemples » est libre, et un code qui ne compile pas n’est pas compté. Chaque exercice rapporte une seule fois,
          et plus rien si vous affichez la solution avant de réussir. À égalité, le premier arrivé passe devant.
        </p>
      </section>
    </main>
  );
}

function Line({ r, me }: { r: Row; me: boolean }) {
  return (
    <li className={cx("flex list-none items-center gap-3 px-4 py-2.5 text-sm", me && "bg-accent/10")}>
      <span className="w-8 shrink-0 tabular-nums text-muted">{r.rank}</span>
      <span className="min-w-0 flex-1 truncate font-medium">
        {r.pseudo}
        {me && <span className="ml-2 text-xs font-normal text-accent">vous</span>}
      </span>
      <span className="hidden text-xs text-muted sm:inline">
        {r.solved} exercice{r.solved > 1 ? "s" : ""}, dont {r.perfect} du premier coup
      </span>
      <span className="w-16 text-right font-medium tabular-nums">{pts(r.points)}</span>
    </li>
  );
}
