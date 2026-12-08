"use client";

import { ArrowRight, CalendarClock, Download, FileText, RotateCcw, Swords, Upload } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  exerciseKey,
  exportProgress,
  getExercise,
  importProgress,
  isDue,
  resetProgress,
  STATUS_LABEL,
  type Status,
  useProgress,
} from "@/lib/progress";
import type { Difficulty, Language } from "@/lib/types";
import { Button, cx, DifficultyBadge, LangBadge, ProgressBar } from "./ui";

export interface ModuleSummary {
  id: string;
  language: Language;
  chapterNumber: number;
  title: string;
  tagline: string;
  exercises: { id: string; title: string; difficulty: Difficulty; paper: boolean; tags: string[] }[];
}

const STATUS_STYLE: Record<Status, string> = {
  "non-vu": "text-muted border-border",
  "a-revoir": "text-warn border-warn/30 bg-warn/10",
  maitrise: "text-ok border-ok/30 bg-ok/10",
};

export function StatusBadge({ s }: { s: Status }) {
  return <span className={cx("rounded-md border px-1.5 py-0.5 text-[11px] font-medium", STATUS_STYLE[s])}>{STATUS_LABEL[s]}</span>;
}

export function Dashboard({
  modules,
  parcours,
}: {
  modules: ModuleSummary[];
  parcours: Record<Language, { title: string; subtitle: string }>;
}) {
  const progress = useProgress();
  const [lang, setLang] = useState<Language | "all">("all");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [diff, setDiff] = useState<Difficulty | "all">("all");
  const [status, setStatus] = useState<Status | "all">("all");
  const [message, setMessage] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const rows = useMemo(
    () =>
      modules.flatMap((m) =>
        m.exercises.map((e) => ({ m, e, p: getExercise(progress, exerciseKey(m.id, e.id)) })),
      ),
    [modules, progress],
  );

  const due = rows.filter((r) => isDue(r.p));

  const filtered = rows.filter(
    (r) =>
      (lang === "all" || r.m.language === lang) &&
      (moduleFilter === "all" || r.m.id === moduleFilter) &&
      (diff === "all" || r.e.difficulty === diff) &&
      (status === "all" || r.p.status === status),
  );

  function stats(list: typeof rows) {
    return {
      total: list.length,
      done: list.filter((r) => r.p.status === "maitrise").length,
      review: list.filter((r) => r.p.status === "a-revoir").length,
    };
  }

  function download() {
    const blob = new Blob([exportProgress()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `reviscode-progression-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function upload(file: File) {
    try {
      importProgress(await file.text());
      setMessage("Progression importée.");
    } catch (e) {
      setMessage(`Import impossible : ${(e as Error).message}`);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-10 px-6 py-10">
      <section className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Réviser, s&apos;entraîner, maîtriser.</h1>
          <p className="mt-1 text-sm text-muted">
            Cours synthétiques → check-up de 3 questions → arène d&apos;exercices testés automatiquement. Calqué sur vos TD.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-border bg-panel px-4 py-3">
          <CalendarClock size={18} className={due.length ? "text-warn" : "text-muted"} />
          <div>
            <div className="text-sm font-medium">
              {due.length} révision{due.length > 1 ? "s" : ""} due{due.length > 1 ? "s" : ""} aujourd&apos;hui
            </div>
            <div className="text-xs text-muted">Répétition espacée : 1 → 2 → 4 → 8 → 16 → 32 jours</div>
          </div>
        </div>
      </section>

      {due.length > 0 && (
        <section className="rounded-xl border border-warn/30 bg-warn/5 p-4">
          <h2 className="mb-3 text-sm font-semibold">À réviser aujourd&apos;hui</h2>
          <div className="flex flex-wrap gap-2">
            {due.map(({ m, e }) => (
              <Link
                key={`${m.id}/${e.id}`}
                href={`/modules/${m.id}/exercices/${e.id}`}
                className="flex items-center gap-2 rounded-lg border border-border bg-panel px-3 py-1.5 text-sm hover:border-muted/50"
              >
                <LangBadge lang={m.language} /> {e.title}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="grid gap-6 md:grid-cols-2">
        {(["python", "java"] as const).map((l) => {
          const mods = modules.filter((m) => m.language === l);
          const s = stats(rows.filter((r) => r.m.language === l));
          return (
            <div key={l} className="rounded-xl border border-border bg-panel">
              <div className="border-b border-border p-5">
                <div className="flex items-center justify-between">
                  <LangBadge lang={l} />
                  <span className="text-xs text-muted">
                    {s.done}/{s.total} maîtrisés
                  </span>
                </div>
                <h2 className="mt-3 text-[15px] font-semibold leading-snug">{parcours[l].title}</h2>
                <p className="text-xs text-muted">{parcours[l].subtitle}</p>
                <ProgressBar value={s.done} max={s.total} className="mt-4" color={l === "python" ? "bg-py" : "bg-java"} />
              </div>
              <ul className="divide-y divide-border">
                {mods.map((m) => {
                  const ms = stats(rows.filter((r) => r.m.id === m.id));
                  const quiz = progress.quizzes[m.id];
                  return (
                    <li key={m.id} className="group flex items-center gap-4 px-5 py-3.5">
                      <span className="w-5 shrink-0 font-mono text-xs text-muted">{String(m.chapterNumber).padStart(2, "0")}</span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{m.title}</div>
                        <div className="mt-1.5 flex items-center gap-3">
                          <ProgressBar value={ms.done} max={ms.total} className="max-w-36" color={l === "python" ? "bg-py" : "bg-java"} />
                          <span className="shrink-0 text-[11px] text-muted">
                            {ms.done}/{ms.total}
                            {ms.review > 0 && <span className="text-warn"> · {ms.review} à revoir</span>}
                            {quiz && ` · quiz ${quiz.score}/${quiz.total}`}
                          </span>
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1 opacity-70 transition group-hover:opacity-100">
                        <Link href={`/modules/${m.id}`} className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted hover:bg-elev hover:text-fg" title="Cours & aide-mémoire">
                          <FileText size={13} /> Cours
                        </Link>
                        <Link href={`/modules/${m.id}/exercices/${m.exercises[0]?.id}`} className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted hover:bg-elev hover:text-fg" title="Arène d'exercices">
                          <Swords size={13} /> Arène
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </section>

      <section className="rounded-xl border border-border bg-panel">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-4">
          <h2 className="mr-auto text-sm font-semibold">Tous les exercices ({filtered.length})</h2>
          <Select value={lang} onChange={(v) => { setLang(v as Language | "all"); setModuleFilter("all"); }} options={[["all", "Tous langages"], ["python", "Python"], ["java", "Java"]]} />
          <Select
            value={moduleFilter}
            onChange={setModuleFilter}
            options={[["all", "Tous les thèmes"], ...modules.filter((m) => lang === "all" || m.language === lang).map((m) => [m.id, `${m.language === "python" ? "Py" : "Java"} ${m.chapterNumber} · ${m.title}`] as [string, string])]}
          />
          <Select value={diff} onChange={(v) => setDiff(v as Difficulty | "all")} options={[["all", "Toutes difficultés"], ["Facile", "Facile"], ["Moyen", "Moyen"], ["Type Annale", "Type Annale"]]} />
          <Select value={status} onChange={(v) => setStatus(v as Status | "all")} options={[["all", "Tous statuts"], ["non-vu", "Non vu"], ["a-revoir", "À revoir"], ["maitrise", "Maîtrisé"]]} />
        </div>
        <ul className="divide-y divide-border">
          {filtered.map(({ m, e, p }) => (
            <li key={`${m.id}/${e.id}`}>
              <Link href={`/modules/${m.id}/exercices/${e.id}`} className="group flex items-center gap-3 px-4 py-2.5 hover:bg-elev/50">
                <LangBadge lang={m.language} />
                <span className="min-w-0 flex-1 truncate text-sm">
                  {e.title}
                  <span className="ml-2 text-xs text-muted">{m.title}</span>
                </span>
                {e.paper && <span className="text-[11px] text-muted" title="Disponible en Mode Papier">✎ papier</span>}
                <DifficultyBadge d={e.difficulty} />
                <span className="w-20 text-right">
                  <StatusBadge s={p.status} />
                </span>
                <ArrowRight size={14} className="text-muted opacity-0 transition group-hover:opacity-100" />
              </Link>
            </li>
          ))}
          {filtered.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted">Aucun exercice ne correspond aux filtres.</li>}
        </ul>
      </section>

      <section className="flex flex-wrap items-center gap-2 text-sm">
        <span className="mr-2 text-muted">Sauvegarde locale (code, statuts, notes, quiz) :</span>
        <Button onClick={download}>
          <Download size={14} /> Exporter en JSON
        </Button>
        <Button onClick={() => fileInput.current?.click()}>
          <Upload size={14} /> Importer
        </Button>
        <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        <Button
          variant="ghost"
          onClick={() => {
            if (confirm("Effacer toute la progression locale (code, statuts, notes) ?")) resetProgress();
          }}
        >
          <RotateCcw size={14} /> Réinitialiser
        </Button>
        {message && <span className="text-xs text-muted">{message}</span>}
      </section>
    </main>
  );
}

function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-8 max-w-56 rounded-md border border-border bg-elev px-2 text-[13px] outline-none focus:border-accent"
    >
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}
