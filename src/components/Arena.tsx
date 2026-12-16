"use client";

import {
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Lightbulb,
  NotebookPen,
  PenLine,
  Play,
  RotateCcw,
  Send,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { onPyState, type PyState, warmupPython } from "@/lib/runners/python";
import {
  exerciseKey,
  getExercise,
  patchExercise,
  readExercise,
  recordSubmission,
  setStatus,
  STATUS_LABEL,
  type Status,
  usePaperMode,
  useProgress,
} from "@/lib/progress";
import type { SubmissionReply } from "@/app/api/soumissions/route";
import { api, refreshAccount, useAccount } from "@/lib/account";
import { type Award, isCounted, isPassed, pointsFor } from "@/lib/points";
import { runTests } from "@/lib/run";
import type { Language, PublicExercise, TestResult } from "@/lib/types";
import { CodeEditor } from "./CodeEditor";
import { Markdown } from "./Markdown";
import { isCorrect, PaperPanel } from "./PaperPanel";
import { type ConsoleState, TestConsole } from "./TestConsole";
import { Button, cx, DifficultyBadge, Kbd } from "./ui";
import type { TraceRequest } from "./viz/TraceDialog";

const TraceDialog = dynamic(() => import("./viz/TraceDialog"), { ssr: false });

interface Props {
  moduleId: string;
  language: Language;
  exercise: PublicExercise;
  siblings: { id: string; title: string }[];
}

type LeftTab = "enonce" | "papier" | "indices" | "notes" | "solution";

export function Arena({ moduleId, language, exercise, siblings }: Props) {
  const key = exerciseKey(moduleId, exercise.id);
  const router = useRouter();
  const progress = useProgress();
  const ep = getExercise(progress, key);
  const [paper, setPaper] = usePaperMode();
  const paperActive = paper && exercise.isPaperModeAvailable;

  const [code, setCode] = useState<string | null>(null);
  const [tab, setTab] = useState<LeftTab>("enonce");
  const [consoleState, setConsoleState] = useState<ConsoleState>({ kind: "idle" });
  const [split, setSplit] = useState(42);
  const [consoleHeight, setConsoleHeight] = useState(38);
  const [pyState, setPyState] = useState<PyState>("idle");
  const [paperAnswers, setPaperAnswers] = useState<string[][]>([]);
  const [paperCorrected, setPaperCorrected] = useState(false);
  const [solution, setSolution] = useState<string | null>(null);
  const [solutionError, setSolutionError] = useState<string | null>(null);
  const account = useAccount();
  const score = account?.exercises[key];
  const [sim, setSim] = useState<TraceRequest | null>(null);
  /** Code et tests de la dernière exécution : c'est elle qu'on rejoue, même si l'éditeur a changé depuis. */
  const [ran, setRan] = useState<{ code: string; tests: PublicExercise["testCases"] } | null>(null);
  const busy = consoleState.kind === "running";
  const container = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);

  // Initialisation à chaque changement d'exercice (code sauvegardé ou squelette).
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setCode(readExercise(key).code ?? exercise.starterCode);
    setConsoleState({ kind: "idle" });
    setPaperAnswers((exercise.paperTasks ?? []).map((t) => t.questions.map(() => "")));
    setPaperCorrected(false);
    setSolution(null);
    setSolutionError(null);
    setTab("enonce");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [key, exercise]);

  useEffect(() => {
    if (paperActive && exercise.paperTasks?.length) setTab("papier"); // eslint-disable-line react-hooks/set-state-in-effect
  }, [paperActive, exercise.paperTasks]);

  // Sauvegarde automatique du code.
  useEffect(() => {
    if (code === null) return;
    const t = setTimeout(() => patchExercise(key, { code }), 400);
    return () => clearTimeout(t);
  }, [code, key]);

  useEffect(() => {
    if (language !== "python") return;
    warmupPython();
    return onPyState(setPyState);
  }, [language]);

  async function execute(submit: boolean) {
    if (code === null || busy || paperActive) return;
    const tests = submit ? exercise.testCases : exercise.testCases.filter((t) => !t.isHidden);
    const label =
      language === "python" && pyState !== "ready" && pyState !== "running"
        ? "Chargement de Python (Pyodide, ~10 s la première fois)…"
        : language === "java"
          ? "Compilation (javac) et exécution…"
          : "Exécution des tests…";
    const graded = submit && !!account; // connecté : le serveur donne les points
    setConsoleState({ kind: "running", label: graded && language === "java" ? "Compilation et correction sur le serveur…" : label });
    setRan({ code, tests });
    // Python tourne toujours d'abord ici ; le serveur revérifie les réussites, et corrige tout le Java.
    let output = graded && language === "java" ? null : await runTests(language, code, tests, exercise.setupFiles);
    let award: Award | null = null;
    if (graded && (!output || isCounted(output))) {
      const failed = !!output && !isPassed(output, tests.length);
      if (output && !failed) setConsoleState({ kind: "running", label: "Réussi ici ! Vérification par le serveur…" });
      try {
        const reply = await api<SubmissionReply>("/api/soumissions", { moduleId, exerciseId: exercise.id, code, failed });
        award = reply.award;
        output = reply.output ?? output;
      } catch (e) {
        // Un échec reste affiché même si le serveur ne répond pas.
        if (!failed) output = { fatal: (e as Error).message, results: [], totalMs: 0, infra: true };
      }
      refreshAccount();
    }
    if (!output) return;
    setConsoleState({ kind: "tests", submit, output, award, visitor: account === null });
    if (submit && !output.infra) {
      const ok = !output.fatal && output.results.length > 0 && output.results.every((r) => r.passed);
      recordSubmission(key, ok);
    }
  }

  async function showSolution() {
    setSolutionError(null);
    try {
      const { solution } = await api<{ solution: string }>("/api/solution", { moduleId, exerciseId: exercise.id });
      setSolution(solution);
      if (ep.status !== "maitrise") setStatus(key, "a-revoir");
      if (account) refreshAccount();
    } catch (e) {
      setSolutionError((e as Error).message);
    }
  }

  function simulate(index: number, r: TestResult | null) {
    const test = ran?.tests[index];
    if (!ran || !test) return;
    setSim({
      title: `${exercise.title} · ${test.isHidden ? "test caché" : "cas"} ${index + 1}`,
      language,
      code: ran.code,
      test,
      info: { expected: r?.expected ?? test.expectedOutput, got: r?.got ?? null, passed: r?.passed ?? false },
      files: exercise.setupFiles,
    });
  }

  function startDrag(axis: "x" | "y") {
    return (e: React.PointerEvent) => {
      e.preventDefault();
      const box = (axis === "x" ? container.current : right.current)?.getBoundingClientRect();
      if (!box) return;
      const move = (ev: PointerEvent) => {
        if (axis === "x") setSplit(Math.min(70, Math.max(25, ((ev.clientX - box.left) / box.width) * 100)));
        else setConsoleHeight(Math.min(75, Math.max(12, ((box.bottom - ev.clientY) / box.height) * 100)));
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        document.body.style.cursor = "";
      };
      document.body.style.cursor = axis === "x" ? "col-resize" : "row-resize";
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    };
  }

  const idx = siblings.findIndex((s) => s.id === exercise.id);
  const prev = siblings[idx - 1];
  const next = siblings[idx + 1];
  const hintsShown = ep.hintsShown ?? 0;
  const examples = exercise.testCases.filter((t) => !t.isHidden);

  function submitPaper() {
    setPaperCorrected(true);
    const qs = (exercise.paperTasks ?? []).flatMap((t, ti) => t.questions.map((q, qi) => ({ q, a: paperAnswers[ti]?.[qi] ?? "" })));
    const correct = qs.filter(({ q, a }) => isCorrect(a, q.answer, q.accepted)).length;
    patchExercise(key, { paperScore: { correct, total: qs.length, date: new Date().toISOString().slice(0, 10) } });
    if (!exercise.paperTasks?.length) setTab("solution");
  }

  const tabs: [LeftTab, string, React.ReactNode][] = [
    ["enonce", "Énoncé", <FileText key="e" size={13} />],
    ...(paperActive && exercise.paperTasks?.length ? [["papier", "Papier", <PenLine key="p" size={13} />] as [LeftTab, string, React.ReactNode]] : []),
    ["indices", `Indices (${hintsShown}/${exercise.hints.length})`, <Lightbulb key="i" size={13} />],
    ["notes", "Mes notes", <NotebookPen key="n" size={13} />],
    ["solution", "Solution", <Eye key="s" size={13} />],
  ];

  return (
    <>
    {sim && <TraceDialog req={sim} onClose={() => setSim(null)} />}
    <div ref={container} className="flex h-[calc(100dvh-5.75rem)] min-h-[480px]">
      {/* ---------- Panneau gauche ---------- */}
      <div className="flex min-w-0 flex-col border-r border-border" style={{ width: `${split}%` }}>
        <div className="flex h-10 shrink-0 items-center gap-1 overflow-x-auto border-b border-border px-2">
          {tabs.map(([id, label, icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cx(
                "flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[12.5px]",
                tab === id ? "bg-elev text-fg" : "text-muted hover:text-fg",
              )}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {tab === "enonce" && (
            <div className="space-y-5">
              <div>
                <h1 className="text-lg font-semibold tracking-tight">{exercise.title}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <DifficultyBadge d={exercise.difficulty} />
                  {account && (
                    <span className={cx("rounded-md border px-1.5 py-0.5 text-[11px] font-medium", score?.points != null ? "border-ok/25 bg-ok/10 text-ok" : "border-accent/30 bg-accent/10 text-accent")}>
                      {score?.points != null
                        ? `Réussi · ${score.points} pt${score.points > 1 ? "s" : ""}`
                        : score?.solutionSeen
                          ? "0 pt (solution vue)"
                          : `${pointsFor(score?.failures ?? 0, false)} pt${pointsFor(score?.failures ?? 0, false) > 1 ? "s" : ""} à gagner`}
                    </span>
                  )}
                  {exercise.isPaperModeAvailable && <span className="text-[11px] text-muted">✎ Mode Papier disponible</span>}
                  {(exercise.tags ?? []).map((t) => (
                    <span key={t} className="rounded-md bg-elev px-1.5 py-0.5 text-[11px] text-muted">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
              <Markdown>{exercise.descriptionMarkdown}</Markdown>
              {exercise.constraints.length > 0 && (
                <div>
                  <h3 className="mb-1.5 text-sm font-semibold">Contraintes</h3>
                  <ul className="space-y-1 text-sm">
                    {exercise.constraints.map((c, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-muted">•</span>
                        <Markdown className="flex-1 [&_p]:m-0">{c}</Markdown>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {examples.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Exemples</h3>
                  {examples.map((t, i) => (
                    <div key={i} className="rounded-md border border-border bg-elev/60 px-3 py-2 font-mono text-[12.5px]">
                      <div>
                        <span className="text-muted">Entrée : </span>
                        <span className="whitespace-pre-wrap">{t.label ?? t.input}</span>
                      </div>
                      <div>
                        <span className="text-muted">Sortie : </span>
                        {t.expectedOutput}
                      </div>
                    </div>
                  ))}
                  <p className="text-xs text-muted">
                    + {exercise.testCases.length - examples.length} test(s) caché(s) (cas limites) à la soumission.
                  </p>
                </div>
              )}
            </div>
          )}

          {tab === "papier" && exercise.paperTasks && (
            <PaperPanel
              tasks={exercise.paperTasks}
              answers={paperAnswers}
              corrected={paperCorrected}
              onChange={(ti, qi, v) => setPaperAnswers((a) => a.map((row, i) => (i === ti ? row.map((x, j) => (j === qi ? v : x)) : row)))}
            />
          )}

          {tab === "indices" && (
            <div className="space-y-3">
              <p className="text-sm text-muted">Les indices se débloquent un par un : essayez d&apos;abord sans !</p>
              {exercise.hints.slice(0, hintsShown).map((h, i) => (
                <div key={i} className="rounded-md border border-warn/30 bg-warn/5 px-3 py-2">
                  <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-warn">Indice {i + 1}</div>
                  <Markdown className="text-sm">{h}</Markdown>
                </div>
              ))}
              {hintsShown < exercise.hints.length && (
                <Button onClick={() => patchExercise(key, { hintsShown: hintsShown + 1 })}>
                  <Lightbulb size={14} /> Débloquer l&apos;indice {hintsShown + 1}
                </Button>
              )}
            </div>
          )}

          {tab === "notes" && (
            <div className="flex h-full flex-col gap-2">
              <p className="text-sm text-muted">Vos notes de révision pour cet exercice (sauvegardées localement).</p>
              <textarea
                value={ep.notes ?? ""}
                onChange={(e) => patchExercise(key, { notes: e.target.value })}
                placeholder="Ex. : penser au cas de la liste vide ; get(cle, 0) pour compter…"
                className="min-h-64 flex-1 resize-none rounded-md border border-border bg-elev p-3 text-sm outline-none focus:border-accent"
              />
            </div>
          )}

          {tab === "solution" &&
            (solution !== null ? (
              <div className="space-y-3">
                <p className="text-sm text-muted">Solution de référence (une parmi d&apos;autres) :</p>
                <div className="overflow-hidden rounded-md border border-border">
                  <CodeEditor language={language} value={solution} readOnly autoHeight fontSize={13} />
                </div>
                <Button onClick={() => setCode(solution)} variant="ghost">
                  Copier dans l&apos;éditeur
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-muted">
                  Regarder la solution trop tôt empêche la mémorisation. Avez-vous essayé les indices ?
                </p>
                {account && score?.points == null && !score?.solutionSeen && (
                  <p className="rounded-md border border-warn/30 bg-warn/5 px-3 py-2 text-[13px] text-warn">
                    Afficher la solution avant d’avoir réussi : cet exercice ne rapportera plus de points.
                  </p>
                )}
                <Button onClick={showSolution}>
                  <Eye size={14} /> Afficher la solution
                </Button>
                {solutionError && <p className="text-[13px] text-bad">{solutionError}</p>}
              </div>
            ))}
        </div>
      </div>

      {/* Poignée de redimensionnement */}
      <div onPointerDown={startDrag("x")} className="w-1 shrink-0 cursor-col-resize bg-border/0 transition hover:bg-accent/50" />

      {/* ---------- Panneau droit ---------- */}
      <div ref={right} className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-10 shrink-0 items-center gap-2 border-b border-border px-2">
          <div className="flex items-center">
            <button
              disabled={!prev}
              onClick={() => prev && router.push(`/modules/${moduleId}/exercices/${prev.id}`)}
              className="flex size-7 items-center justify-center rounded-md text-muted hover:bg-elev hover:text-fg disabled:opacity-30"
              title="Exercice précédent"
            >
              <ChevronLeft size={15} />
            </button>
            <select
              value={exercise.id}
              onChange={(e) => router.push(`/modules/${moduleId}/exercices/${e.target.value}`)}
              className="h-7 max-w-52 rounded-md border border-border bg-elev px-1.5 text-[12.5px] outline-none"
            >
              {siblings.map((s, i) => (
                <option key={s.id} value={s.id}>
                  {i + 1}. {s.title}
                </option>
              ))}
            </select>
            <button
              disabled={!next}
              onClick={() => next && router.push(`/modules/${moduleId}/exercices/${next.id}`)}
              className="flex size-7 items-center justify-center rounded-md text-muted hover:bg-elev hover:text-fg disabled:opacity-30"
              title="Exercice suivant"
            >
              <ChevronRight size={15} />
            </button>
          </div>
          <select
            value={ep.status}
            onChange={(e) => setStatus(key, e.target.value as Status)}
            className={cx(
              "h-7 rounded-md border border-border bg-elev px-1.5 text-[12.5px] outline-none",
              ep.status === "maitrise" && "text-ok",
              ep.status === "a-revoir" && "text-warn",
            )}
            title="Statut de révision"
          >
            {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
          {ep.nextReview && <span className="hidden text-[11px] text-muted xl:inline">révision : {ep.nextReview}</span>}

          <div className="ml-auto flex items-center gap-1.5">
            {language === "python" && (
              <span className="hidden items-center gap-1.5 text-[11px] text-muted md:flex" title="Interpréteur Python (Pyodide / WebAssembly)">
                <span
                  className={cx(
                    "size-1.5 rounded-full",
                    pyState === "ready" ? "bg-ok" : pyState === "idle" ? "bg-muted" : "animate-pulse bg-warn",
                  )}
                />
                Pyodide
              </span>
            )}
            {language === "java" && <span className="hidden text-[11px] text-muted md:inline">JDK · javac</span>}
            <label
              className={cx(
                "flex h-7 cursor-pointer items-center gap-1.5 rounded-md border px-2 text-[12.5px]",
                paperActive ? "border-accent/60 bg-accent/10 text-fg" : "border-border text-muted hover:text-fg",
                !exercise.isPaperModeAvailable && "cursor-not-allowed opacity-40",
              )}
              title={exercise.isPaperModeAvailable ? "Mode Papier : sans exécution ni aide, comme en partiel" : "Mode Papier indisponible pour cet exercice"}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={paperActive}
                disabled={!exercise.isPaperModeAvailable}
                onChange={(e) => setPaper(e.target.checked)}
              />
              <PenLine size={13} /> Mode Papier
              <span className={cx("ml-0.5 h-3.5 w-6 rounded-full p-0.5 transition", paperActive ? "bg-accent" : "bg-border")}>
                <span className={cx("block size-2.5 rounded-full bg-white transition", paperActive && "translate-x-2.5")} />
              </span>
            </label>
            <button
              onClick={() => {
                if (confirm("Remettre le squelette de départ ? Votre code actuel sera perdu.")) setCode(exercise.starterCode);
              }}
              className="flex size-7 items-center justify-center rounded-md text-muted hover:bg-elev hover:text-fg"
              title="Réinitialiser le code"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>

        <div className="relative min-h-0 flex-1">
          {paperActive && (
            <div className="pointer-events-none absolute right-3 top-2 z-10 rounded-md border border-accent/40 bg-panel/90 px-2 py-1 text-[11px] text-accent">
              ✎ Copie papier — ni coloration, ni complétion, ni exécution
            </div>
          )}
          {code !== null && (
            <CodeEditor
              language={language}
              value={code}
              onChange={setCode}
              paper={paperActive}
              onRun={() => execute(false)}
              onSubmit={() => (paperActive ? submitPaper() : execute(true))}
            />
          )}
        </div>

        <div onPointerDown={startDrag("y")} className="h-1 shrink-0 cursor-row-resize border-t border-border transition hover:bg-accent/50" />

        <div className="flex shrink-0 flex-col" style={{ height: `${consoleHeight}%` }}>
          <div className="flex h-10 shrink-0 items-center gap-2 border-b border-border px-3">
            <span className="text-[12.5px] font-medium text-muted">{paperActive ? "Copie" : "Console de tests"}</span>
            <div className="ml-auto flex items-center gap-2">
              {paperActive ? (
                <>
                  <Button variant="primary" onClick={submitPaper} disabled={paperCorrected}>
                    <Send size={13} /> Rendre la copie
                  </Button>
                  {paperCorrected && (
                    <Button
                      onClick={() => {
                        setPaper(false);
                      }}
                    >
                      Quitter le Mode Papier et tester mon code
                    </Button>
                  )}
                </>
              ) : (
                <>
                  <Button onClick={() => execute(false)} disabled={busy} title="Exécuter les cas visibles">
                    <Play size={13} /> Exécuter les exemples <Kbd>⌘↵</Kbd>
                  </Button>
                  <Button variant="success" onClick={() => execute(true)} disabled={busy} title="Tous les tests, y compris cachés">
                    <Send size={13} /> Soumettre <Kbd>⌘⇧↵</Kbd>
                  </Button>
                </>
              )}
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {paperActive ? (
              <div className="p-4 text-sm text-muted">
                {paperCorrected ? (
                  <span>
                    Copie rendue. {exercise.paperTasks?.length ? "La correction détaillée est dans l'onglet « Papier »." : ""} La solution de référence est dans l&apos;onglet «
                    Solution » : comparez-la à votre copie, puis quittez le Mode Papier pour vérifier votre code avec les tests.
                  </span>
                ) : (
                  <span>
                    Écrivez comme sur une copie d&apos;examen. {exercise.paperTasks?.length ? "Répondez aussi aux questions de l'onglet « Papier » (traçage / débogage). " : ""}
                    Puis « Rendre la copie » pour obtenir la correction.
                  </span>
                )}
                {ep.paperScore && (
                  <div className="mt-2 text-xs">
                    Dernière copie : {ep.paperScore.correct}/{ep.paperScore.total} bonnes réponses ({ep.paperScore.date})
                  </div>
                )}
              </div>
            ) : (
              <TestConsole state={consoleState} language={language} onSimulate={simulate} />
            )}
          </div>
        </div>
      </div>
      <Link href={`/modules/${moduleId}`} className="sr-only">
        Retour au cours
      </Link>
    </div>
    </>
  );
}
