"use client";

import { ArrowRight, CircleCheck, TriangleAlert } from "lucide-react";
import { useMemo } from "react";
import type { Language, TraceOutput } from "@/lib/types";
import { analyse, type TestInfo } from "@/lib/viz/memory";
import { cx } from "../ui";
import { memoryFrame, MemoryScene } from "./MemoryScene";
import { usePlayer, VizShell } from "./Shell";

const HINT = "Cliquez sur une variable pour voir qui partage son objet · déplacez les objets · tournez la vue dans le vide";

/** Rejoue une exécution enregistrée dans la vue 3D de la mémoire. */
export function MemoryPlayer({
  title, code, language, trace, test, controls, autoplay, onClose,
}: {
  title: string;
  code: string;
  language: Language;
  trace: TraceOutput;
  test?: TestInfo;
  controls?: React.ReactNode;
  autoplay?: boolean;
  onClose?: () => void;
}) {
  const mem = useMemo(() => analyse(structuredClone(trace), code, language, test), [trace, code, language, test]);
  const lines = useMemo(() => code.replace(/\s+$/, "").split("\n"), [code]);
  const player = usePlayer(mem.steps.length, 1100, autoplay);
  const frame = useMemo(() => memoryFrame(mem.steps, player.step), [mem, player.step]);
  const d = mem.diagnosis;

  return (
    <VizShell
      title={title}
      hint={HINT}
      code={lines}
      steps={mem.steps}
      player={player}
      frame={frame}
      controls={controls}
      floor={false}
      mark={d?.tone === "bad" ? d.step : null}
      onClose={onClose}
      banner={
        d && (
          <div className={cx("flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border px-3 py-2 text-[13px]", d.tone === "bad" ? "bg-bad/10" : "bg-ok/10")}>
            {d.tone === "bad" ? <TriangleAlert size={15} className="shrink-0 text-bad" /> : <CircleCheck size={15} className="shrink-0 text-ok" />}
            <p className="min-w-0 flex-1 basis-72">{d.text}</p>
            {d.step !== null && (
              <button className="flex h-8 items-center gap-1.5 rounded-md bg-bad px-3 font-medium text-bg transition hover:opacity-90 active:scale-95" onClick={() => player.go(d.step!)}>
                Aller à l’erreur <ArrowRight size={14} />
              </button>
            )}
          </div>
        )
      }
    >
      <MemoryScene mem={mem} at={player.step} />
    </VizShell>
  );
}
