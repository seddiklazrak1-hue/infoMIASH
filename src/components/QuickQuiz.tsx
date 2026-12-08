"use client";

import { Check, RotateCcw, X } from "lucide-react";
import { useState } from "react";
import { recordQuiz, useProgress } from "@/lib/progress";
import type { QuizQuestion } from "@/lib/types";
import { Markdown } from "./Markdown";
import { Button, cx } from "./ui";

export function QuickQuiz({ moduleId, questions }: { moduleId: string; questions: QuizQuestion[] }) {
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [checked, setChecked] = useState(false);
  const progress = useProgress();
  const previous = progress.quizzes[moduleId];

  const score = answers.filter((a, i) => a === questions[i].correctIndex).length;

  function validate() {
    setChecked(true);
    recordQuiz(moduleId, score, questions.length);
  }

  return (
    <div className="space-y-4">
      {questions.map((q, qi) => (
        <div key={qi} className="rounded-lg border border-border bg-panel p-4">
          <div className="mb-3 flex gap-2 text-sm font-medium">
            <span className="text-muted">{qi + 1}.</span>
            <Markdown className="flex-1">{q.question}</Markdown>
          </div>
          <div className="grid gap-2">
            {q.options.map((opt, oi) => {
              const selected = answers[qi] === oi;
              const correct = oi === q.correctIndex;
              return (
                <button
                  key={oi}
                  disabled={checked}
                  onClick={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))}
                  className={cx(
                    "flex items-center gap-2 rounded-md border px-3 py-2 text-left text-sm transition",
                    !checked && (selected ? "border-accent bg-accent/10" : "border-border hover:border-muted/60"),
                    checked && correct && "border-ok/50 bg-ok/10",
                    checked && selected && !correct && "border-bad/50 bg-bad/10",
                    checked && !selected && !correct && "border-border opacity-60",
                  )}
                >
                  <span className="font-mono text-xs text-muted">{String.fromCharCode(65 + oi)}</span>
                  <span className="flex-1 font-mono text-[13px]">{opt}</span>
                  {checked && correct && <Check size={14} className="text-ok" />}
                  {checked && selected && !correct && <X size={14} className="text-bad" />}
                </button>
              );
            })}
          </div>
          {checked && (
            <div className="mt-3 rounded-md bg-elev px-3 py-2 text-sm">
              <Markdown>{q.explanation}</Markdown>
            </div>
          )}
        </div>
      ))}
      <div className="flex items-center gap-3">
        {!checked ? (
          <Button variant="primary" onClick={validate} disabled={answers.some((a) => a === null)}>
            Valider le check-up
          </Button>
        ) : (
          <>
            <span className={cx("text-sm font-medium", score === questions.length ? "text-ok" : "text-warn")}>
              Score : {score}/{questions.length}
              {score === questions.length ? " — prêt pour l'arène !" : " — relisez le cours avant de coder."}
            </span>
            <Button
              variant="ghost"
              onClick={() => {
                setChecked(false);
                setAnswers(questions.map(() => null));
              }}
            >
              <RotateCcw size={14} /> Recommencer
            </Button>
          </>
        )}
        {!checked && previous && (
          <span className="text-xs text-muted">
            Dernier score : {previous.score}/{previous.total} ({previous.date})
          </span>
        )}
      </div>
    </div>
  );
}
