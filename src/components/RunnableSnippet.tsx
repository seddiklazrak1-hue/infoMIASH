"use client";

import { Box, Play, RotateCcw } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { runCode } from "@/lib/run";
import type { Language, RunOutput } from "@/lib/types";
import { CodeEditor } from "./CodeEditor";
import { Button } from "./ui";
import type { TraceRequest } from "./viz/TraceDialog";

const TraceDialog = dynamic(() => import("./viz/TraceDialog"), { ssr: false });

/** Mini-bloc « Tester cet exemple » : éditable et exécutable sur place. */
export function RunnableSnippet({ language, code, title = "Tester cet exemple" }: { language: Language; code: string; title?: string }) {
  const [value, setValue] = useState(code.trimEnd());
  const [out, setOut] = useState<RunOutput | null>(null);
  const [busy, setBusy] = useState(false);
  const [sim, setSim] = useState<TraceRequest | null>(null);

  async function run() {
    setBusy(true);
    setOut(await runCode(language, value));
    setBusy(false);
  }

  return (
    <div className="not-prose my-4 overflow-hidden rounded-lg border border-border bg-panel">
      <div className="flex items-center justify-between border-b border-border px-3 py-1.5">
        <span className="text-xs font-medium text-muted">{title}</span>
        <div className="flex gap-1">
          <Button variant="ghost" className="h-7 px-2" onClick={() => { setValue(code.trimEnd()); setOut(null); }} title="Réinitialiser">
            <RotateCcw size={13} />
          </Button>
          <Button variant="ghost" className="h-7 px-2" onClick={() => setSim({ title: "Exécution pas à pas", language, code: value })} title="Rejouer ce code pas à pas, en 3D">
            <Box size={13} /> 3D
          </Button>
          <Button variant="primary" className="h-7" onClick={run} disabled={busy}>
            <Play size={13} /> {busy ? "Exécution…" : "Exécuter"}
          </Button>
        </div>
      </div>
      <CodeEditor language={language} value={value} onChange={setValue} onRun={run} autoHeight fontSize={13} minLines={3} />
      {sim && <TraceDialog req={sim} onClose={() => setSim(null)} />}
      {out && (
        <div className="border-t border-border bg-elev/60 px-3 py-2 font-mono text-[12.5px]">
          {out.stdout && <pre className="whitespace-pre-wrap">{out.stdout}</pre>}
          {out.stderr && <pre className="whitespace-pre-wrap text-warn">{out.stderr}</pre>}
          {out.error && <pre className="whitespace-pre-wrap text-bad">{out.error}</pre>}
          {!out.stdout && !out.error && !out.stderr && <span className="text-muted">(aucune sortie)</span>}
          <div className="mt-1 text-[11px] text-muted">
            {out.timeMs.toFixed(1)} ms
            {out.calls !== undefined && ` · ${out.calls} appel(s) de fonction · ${out.lines} ligne(s) exécutée(s)`}
          </div>
        </div>
      )}
    </div>
  );
}
