"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { traceCode } from "@/lib/run";
import type { Language, TestCase, TraceOutput } from "@/lib/types";
import type { TestInfo } from "@/lib/viz/memory";
import { MemoryPlayer } from "./MemoryPlayer";

export interface TraceRequest {
  title: string;
  language: Language;
  code: string;
  test?: TestCase;
  info?: TestInfo;
  files?: Record<string, string>;
}

/** Enregistre l'exécution demandée puis la rejoue en plein écran. */
export default function TraceDialog({ req, onClose }: { req: TraceRequest; onClose: () => void }) {
  const [trace, setTrace] = useState<TraceOutput | null>(null);

  useEffect(() => {
    let alive = true;
    traceCode(req.language, req.code, req.test, req.files).then((t) => alive && setTrace(t));
    return () => {
      alive = false;
    };
  }, [req]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  if (trace?.steps.length)
    return createPortal(
      <MemoryPlayer title={req.title} code={req.code} language={req.language} trace={trace} test={req.info} autoplay onClose={onClose} />,
      document.body,
    );
  return createPortal(
    <div role="dialog" aria-label={req.title} className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-bg p-6 text-center">
      {trace ? (
        <>
          <p className="text-sm font-medium">Simulation impossible</p>
          <pre className="max-w-xl whitespace-pre-wrap text-left font-mono text-[12.5px] text-bad">{trace.error ?? "Aucune ligne de votre code n’a été exécutée par ce test."}</pre>
        </>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted">
          <span className="size-2 animate-pulse rounded-full bg-accent" /> Enregistrement de l’exécution, ligne par ligne…
        </p>
      )}
      <button onClick={onClose} className="flex h-8 items-center gap-1.5 rounded-md border border-border bg-elev px-3 text-[13px]">
        <X size={14} /> Fermer
      </button>
    </div>,
    document.body,
  );
}
