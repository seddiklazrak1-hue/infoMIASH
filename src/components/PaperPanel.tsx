"use client";

import { Check, PenLine, X } from "lucide-react";
import type { PaperTask } from "@/lib/types";
import { Markdown } from "./Markdown";
import { cx } from "./ui";

export function normalizeAnswer(s: string): string {
  return s
    .toLowerCase()
    .replace(/["“”«»]/g, "'")
    .replace(/\s+/g, "")
    .replace(/[.;]+$/, "");
}

export function isCorrect(given: string, answer: string, accepted?: string[]): boolean {
  const g = normalizeAnswer(given);
  return [answer, ...(accepted ?? [])].some((a) => normalizeAnswer(a) === g);
}

interface Props {
  tasks: PaperTask[];
  answers: string[][];
  onChange: (task: number, question: number, value: string) => void;
  corrected: boolean;
}

/** Exercices de traçage mémoire / débogage statique (Mode Papier). */
export function PaperPanel({ tasks, answers, onChange, corrected }: Props) {
  return (
    <div className="space-y-6">
      {tasks.map((task, ti) => (
        <section key={ti} className="space-y-3 rounded-lg border border-border bg-panel p-4">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted">
            <PenLine size={13} />
            {task.kind === "trace" ? "Traçage mémoire" : "Débogage statique"} · sans exécuter
          </div>
          <Markdown>{task.prompt}</Markdown>
          <pre className="overflow-x-auto rounded-md border border-border bg-elev p-3 font-mono text-[12.5px] leading-relaxed">
            {task.code.split("\n").map((line, i) => (
              <div key={i} className="flex">
                <span className="mr-3 w-5 shrink-0 select-none text-right text-muted/60">{i + 1}</span>
                <span className="whitespace-pre">{line}</span>
              </div>
            ))}
          </pre>
          <ol className="space-y-3">
            {task.questions.map((q, qi) => {
              const value = answers[ti]?.[qi] ?? "";
              const ok = corrected && isCorrect(value, q.answer, q.accepted);
              return (
                <li key={qi} className="space-y-1.5">
                  <div className="text-sm">
                    <Markdown>{`**Q${qi + 1}.** ${q.question}`}</Markdown>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      value={value}
                      disabled={corrected}
                      onChange={(e) => onChange(ti, qi, e.target.value)}
                      spellCheck={false}
                      placeholder="Votre réponse…"
                      className={cx(
                        "h-8 flex-1 rounded-md border bg-elev px-2.5 font-mono text-[13px] outline-none focus:border-accent",
                        !corrected && "border-border",
                        corrected && (ok ? "border-ok/60" : "border-bad/60"),
                      )}
                    />
                    {corrected && (ok ? <Check size={16} className="text-ok" /> : <X size={16} className="text-bad" />)}
                  </div>
                  {corrected && !ok && (
                    <p className="text-xs text-muted">
                      Réponse attendue : <code className="font-mono text-ok">{q.answer}</code>
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
          {corrected && (
            <div className="space-y-3 border-t border-border pt-3">
              <p className="text-xs font-medium uppercase tracking-wide text-accent">Correction pas à pas</p>
              {task.steps.map((s, si) => (
                <div key={si} className="flex gap-3">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent/15 font-mono text-[11px] text-accent">
                    {si + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Markdown className="text-sm">{s.explanation}</Markdown>
                    {s.memory && (
                      <pre className="overflow-x-auto rounded-md border border-border bg-elev px-3 py-2 font-mono text-[12px] leading-relaxed text-fg/90">
                        {s.memory}
                      </pre>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
