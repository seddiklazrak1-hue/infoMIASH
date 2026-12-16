"use client";

import { Box, Check, ChevronDown, ChevronRight, Lock, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Award } from "@/lib/points";
import type { Language, RunOutput, TestResult, TestRunOutput } from "@/lib/types";
import { Button, cx } from "./ui";

export type ConsoleState =
  | { kind: "idle" }
  | { kind: "running"; label: string }
  | { kind: "tests"; submit: boolean; output: TestRunOutput; award: Award | null; visitor: boolean }
  | { kind: "run"; output: RunOutput };

function Field({ label, children, tone }: { label: string; children: React.ReactNode; tone?: "bad" | "ok" | "warn" }) {
  return (
    <div>
      <div className="mb-0.5 text-[11px] font-medium uppercase tracking-wide text-muted">{label}</div>
      <pre
        className={cx(
          "overflow-x-auto whitespace-pre-wrap rounded-md border border-border bg-elev px-2.5 py-1.5 font-mono text-[12.5px]",
          tone === "bad" && "text-bad",
          tone === "ok" && "text-ok",
          tone === "warn" && "text-warn",
        )}
      >
        {children}
      </pre>
    </div>
  );
}

function CaseRow({ r, language, defaultOpen, revealHidden, onSimulate }: { r: TestResult; language: Language; defaultOpen: boolean; revealHidden: boolean; onSimulate: (r: TestResult) => void }) {
  const [open, setOpen] = useState(defaultOpen);
  const showDetails = !r.hidden || revealHidden;
  return (
    <li className="rounded-md border border-border bg-panel">
      <button className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px]" onClick={() => setOpen((o) => !o)} disabled={!showDetails}>
        {r.passed ? <Check size={14} className="text-ok" /> : <X size={14} className="text-bad" />}
        <span className="font-medium">{r.hidden ? `Test caché n°${r.index + 1}` : `Cas ${r.index + 1}`}</span>
        {r.hidden && !showDetails && <Lock size={12} className="text-muted" />}
        {showDetails && <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted">{r.input}</span>}
        <span className="ml-auto shrink-0 text-[11px] text-muted">
          {r.timeMs.toFixed(r.timeMs < 1 ? 3 : 1)} ms
          {language === "python" && r.calls !== undefined && ` · ${r.calls} appel${r.calls > 1 ? "s" : ""}`}
        </span>
        {showDetails && (open ? <ChevronDown size={14} className="text-muted" /> : <ChevronRight size={14} className="text-muted" />)}
      </button>
      {open && showDetails && (
        <div className="space-y-2 border-t border-border px-3 py-2.5">
          <Button variant={r.passed ? "secondary" : "primary"} onClick={() => onSimulate(r)}>
            <Box size={14} /> {r.passed ? "Voir l’exécution en 3D" : "Voir mon erreur en 3D"}
          </Button>
          <Field label="Entrée">{r.input}</Field>
          <div className="grid gap-2 md:grid-cols-2">
            <Field label="Sortie attendue" tone="ok">
              {r.expected}
            </Field>
            <Field label="Sortie obtenue" tone={r.passed ? "ok" : "bad"}>
              {r.got ?? "—"}
            </Field>
          </div>
          {r.error && (
            <Field label="Erreur" tone="bad">
              {r.error}
            </Field>
          )}
          {r.stdout && <Field label="Sortie standard (print)">{r.stdout}</Field>}
          {language === "python" && r.lines !== undefined && (
            <p className="text-[11px] text-muted">
              Instrumentation : {r.calls} appel(s) de vos fonctions (récursion comprise) · {r.lines} ligne(s) de votre code exécutée(s).
            </p>
          )}
        </div>
      )}
    </li>
  );
}

const pts = (n: number) => `${n} point${n > 1 ? "s" : ""}`;

/** Résultat de la soumission pour le classement. */
function AwardBanner({ award: a, passed }: { award: Award; passed: boolean }) {
  if (a.already) return <p className="text-[13px] text-muted">Exercice déjà réussi : vos points sont acquis, entraînez-vous librement.</p>;
  if (!passed)
    return (
      <p className="text-[13px] text-muted">
        {a.solutionSeen ? "Solution déjà vue : cet exercice ne rapporte plus de points." : `Pas encore : ${pts(a.next)} à gagner au prochain essai.`}
      </p>
    );
  if (!a.gained) return <p className="text-[13px] text-muted">Réussi, sans point : la solution avait été affichée avant.</p>;
  const climbed = a.rank !== null && (a.previousRank === null || a.rank < a.previousRank);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-ok/30 bg-ok/10 px-4 py-3">
      <span className="award-pop text-2xl font-semibold tabular-nums text-ok">+{a.gained}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{a.first ? "Réussi du premier coup !" : "Exercice réussi !"}</p>
        <p className="text-[13px] text-muted">
          {pts(a.total)} au total
          {a.rank !== null && ` · ${a.rank === 1 ? "vous êtes au sommet !" : a.previousRank === null ? `vous entrez au classement, ${a.rank}e` : climbed ? `vous montez à la ${a.rank}e place` : `${a.rank}e place`}`}
        </p>
      </div>
      <Link href="/classement" className="text-[13px] font-medium text-ok hover:underline">
        Voir le classement
      </Link>
    </div>
  );
}

export function TestConsole({ state, language, onSimulate }: { state: ConsoleState; language: Language; onSimulate: (index: number, r: TestResult | null) => void }) {
  if (state.kind === "idle") {
    return (
      <p className="p-4 text-sm text-muted">
        Lancez <span className="text-fg">Exécuter les exemples</span> pour tester les cas visibles, puis{" "}
        <span className="text-fg">Soumettre</span> pour la batterie complète (cas limites cachés compris).
      </p>
    );
  }
  if (state.kind === "running") {
    return (
      <p className="flex items-center gap-2 p-4 text-sm text-muted">
        <span className="size-2 animate-pulse rounded-full bg-accent" /> {state.label}
      </p>
    );
  }
  if (state.kind === "run") {
    const o = state.output;
    return (
      <div className="space-y-2 p-3">
        {o.stdout && <Field label="Sortie standard">{o.stdout}</Field>}
        {o.error && (
          <Field label="Erreur" tone="bad">
            {o.error}
          </Field>
        )}
        {!o.stdout && !o.error && <p className="text-sm text-muted">(aucune sortie)</p>}
        <p className="text-[11px] text-muted">{o.timeMs.toFixed(1)} ms</p>
      </div>
    );
  }

  const { output, submit, award, visitor } = state;
  const passed = output.results.filter((r) => r.passed).length;
  const total = output.results.length;
  const allOk = !output.fatal && total > 0 && passed === total;
  const firstHiddenFail = output.results.find((r) => r.hidden && !r.passed);

  return (
    <div className="space-y-3 p-3">
      <div className="flex items-center gap-3">
        <span className={cx("text-base font-semibold", allOk ? "text-ok" : "text-bad")}>
          {output.infra ? "Correction impossible" : output.fatal && total === 0 ? (language === "java" ? "Erreur de compilation" : "Erreur") : allOk ? (submit ? "Accepté ✓" : "Exemples réussis ✓") : "Échec"}
        </span>
        {total > 0 && (
          <span className="text-sm text-muted">
            {passed}/{total} test{total > 1 ? "s" : ""} réussi{passed > 1 ? "s" : ""} · {output.totalMs.toFixed(0)} ms
          </span>
        )}
      </div>
      {award && <AwardBanner award={award} passed={allOk} />}
      {submit && visitor && allOk && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-accent/30 bg-accent/10 px-3 py-2 text-[13px]">
          Cette réussite ne compte pas au classement.
          <Link href="/inscription" className="font-medium text-accent hover:underline">
            Créer un compte pour gagner des points
          </Link>
        </p>
      )}
      {output.fatal && (
        <Field label={output.infra ? "Service" : language === "java" && total === 0 ? "javac" : "Erreur"} tone="bad">
          {output.fatal}
        </Field>
      )}
      {/* Délai dépassé : le premier test resté sans résultat est celui qui boucle. */}
      {output.fatal?.startsWith("Délai") && (
        <Button variant="primary" onClick={() => onSimulate(Math.max(0, output.results.findIndex((r) => r.got === null && !r.passed)), null)}>
          <Box size={14} /> Voir mon erreur en 3D
        </Button>
      )}
      {submit && allOk && (
        <p className="rounded-md border border-ok/30 bg-ok/10 px-3 py-2 text-[13px] text-ok">
          Tous les tests passent, y compris les cas limites cachés. Exercice marqué « Maîtrisé » — prochaine révision programmée.
        </p>
      )}
      <ul className="space-y-1.5">
        {output.results.map((r) => (
          <CaseRow
            key={r.index}
            r={r}
            language={language}
            defaultOpen={!r.passed && (r === output.results.find((x) => !x.passed))}
            revealHidden={r === firstHiddenFail}
            onSimulate={(x) => onSimulate(x.index, x)}
          />
        ))}
      </ul>
    </div>
  );
}
