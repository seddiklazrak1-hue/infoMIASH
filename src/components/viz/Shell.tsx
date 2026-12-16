"use client";

import { ChevronLeft, ChevronRight, Maximize2, Minimize2, Pause, Play, RotateCcw, Scan, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Step } from "@/lib/viz/traces";
import { cx } from "../ui";
import { type Frame, Stage } from "./engine";

const SPEEDS = [0.5, 1, 2, 4];

/** Lecteur pas à pas. `step` est toujours borné : on peut changer la trace sans précaution. */
export function usePlayer(length: number, base = 750, autoplay = false) {
  const [raw, setRaw] = useState(0);
  const [playing, setPlaying] = useState(autoplay);
  const [speed, setSpeed] = useState(1);
  const last = length - 1;
  const step = Math.min(raw, last);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      if (step >= last) setPlaying(false);
      else setRaw(step + 1);
    }, base / speed);
    return () => clearTimeout(t);
  }, [playing, step, last, speed, base]);

  return {
    step, last, playing, speed, setSpeed,
    go: (n: number) => { setPlaying(false); setRaw(Math.max(0, Math.min(last, n))); },
    toggle: () => { if (!playing && step >= last) setRaw(0); setPlaying(!playing); },
    reset: () => { setPlaying(false); setRaw(0); },
  };
}
export type Player = ReturnType<typeof usePlayer>;

const KW = /(\b(?:def|for|in|if|not|while|return|int|break|new|range|len|sorted|True|False)\b)/;
function CodeLine({ text }: { text: string }) {
  return text.split(KW).map((t, i) => (i % 2 ? <span key={i} className="text-accent">{t}</span> : t));
}

const LINE = 22;
function CodePanel({ code, line }: { code: string[]; line: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || line < 1) return;
    const y = (line - 1) * LINE;
    if (y < el.scrollTop + LINE || y > el.scrollTop + el.clientHeight - 2 * LINE) el.scrollTo({ top: y - el.clientHeight / 2, behavior: "smooth" });
  }, [line]);
  return (
    <div ref={box} className="max-h-[300px] overflow-auto py-2 font-mono text-[12.5px]">
      <div className="relative w-max min-w-full">
        <div
          className="absolute inset-x-0 top-0 border-l-2 border-accent data-[off]:opacity-0 bg-accent/15 transition-transform duration-200 ease-out motion-reduce:transition-none"
          data-off={line < 1 || undefined}
          style={{ height: LINE, transform: `translateY(${(line - 1) * LINE}px)` }}
        />
        {code.map((l, i) => (
          <div key={i} className={cx("relative whitespace-pre px-3 transition-colors", i + 1 === line ? "text-fg" : "text-fg/65")} style={{ height: LINE, lineHeight: `${LINE}px` }}>
            <CodeLine text={l} />
          </div>
        ))}
      </div>
    </div>
  );
}

interface ShellProps {
  title: string;
  hint: string;
  code: string[];
  steps: Step[];
  player: Player;
  frame: Frame;
  controls?: React.ReactNode;
  children: React.ReactNode;
  /** Bandeau au-dessus de la scène (diagnostic). */
  banner?: React.ReactNode;
  /** Étape signalée sur la barre de progression. */
  mark?: number | null;
  floor?: boolean;
  /** Présent : l'animation occupe tout l'écran et se ferme. */
  onClose?: () => void;
}

const iconBtn = "flex size-9 items-center justify-center rounded-md text-muted transition hover:bg-elev hover:text-fg active:scale-95 disabled:opacity-30";

export function VizShell({ title, hint, code, steps, player: p, frame, controls, children, banner, mark, floor, onClose }: ShellProps) {
  const [big, setBig] = useState(!!onClose);
  const [recenter, setRecenter] = useState(0);
  const s = steps[p.step];

  useEffect(() => {
    if (!big) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && (onClose ? onClose() : setBig(false));
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", esc);
    };
  }, [big, onClose]);

  function onKey(e: React.KeyboardEvent) {
    if ((e.target as HTMLElement).closest("input,button,select") && e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    if (e.key === " ") p.toggle();
    else if (e.key === "ArrowRight") p.go(p.step + 1);
    else if (e.key === "ArrowLeft") p.go(p.step - 1);
    else return;
    e.preventDefault();
  }

  return (
    <section
      aria-label={`Animation 3D : ${title}`}
      tabIndex={0}
      onKeyDown={onKey}
      className={cx(
        "not-prose @container flex flex-col overflow-hidden border border-border bg-panel outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
        big ? "fixed inset-0 z-50" : "my-5 rounded-lg",
      )}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border px-3 py-2">
        <span className="text-[13px] font-medium">{title}</span>
        <div className="order-last flex w-full flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted @2xl:order-none @2xl:ml-auto @2xl:w-auto">{controls}</div>
        <div className="ml-auto flex @2xl:ml-0">
          <button className={iconBtn} onClick={() => setRecenter((r) => r + 1)} title="Recentrer la vue" aria-label="Recentrer la vue"><Scan size={15} /></button>
          <button className={iconBtn} onClick={() => (onClose ? onClose() : setBig(!big))} title={onClose ? "Fermer (Échap)" : big ? "Réduire (Échap)" : "Agrandir"} aria-label={onClose ? "Fermer" : big ? "Réduire" : "Agrandir"}>
            {onClose ? <X size={16} /> : big ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        </div>
      </div>

      {banner}

      <div className={cx("grid min-h-0 grid-cols-1 @4xl:grid-cols-[1fr_360px]", big && "flex-1 grid-rows-[1fr_auto] @4xl:grid-rows-1")}>
        <div className="flex min-h-0 min-w-0 flex-col">
          <div className={cx("relative min-w-0 cursor-grab select-none active:cursor-grabbing", big ? "min-h-0 flex-1" : "h-[360px] @4xl:h-[470px]")}>
            <Stage frame={frame} recenter={recenter} zoom={big} floor={floor}>{children}</Stage>
            <p className="pointer-events-none absolute inset-x-3 bottom-2 text-center text-[11.5px] text-muted">{hint}</p>
          </div>
          <div className="flex items-center gap-1 border-t border-border px-2 py-1.5">
            <button className={iconBtn} onClick={p.reset} title="Revenir au début" aria-label="Revenir au début"><RotateCcw size={15} /></button>
            <button className={iconBtn} onClick={() => p.go(p.step - 1)} disabled={p.step === 0} title="Étape précédente (←)" aria-label="Étape précédente"><ChevronLeft size={17} /></button>
            <button
              className="flex size-9 items-center justify-center rounded-full bg-accent text-accent-fg transition hover:opacity-90 active:scale-95"
              onClick={p.toggle}
              title="Lecture / pause (espace)"
              aria-label={p.playing ? "Pause" : "Lecture"}
            >
              {p.playing ? <Pause size={15} /> : <Play size={15} className="translate-x-px" />}
            </button>
            <button className={iconBtn} onClick={() => p.go(p.step + 1)} disabled={p.step === p.last} title="Étape suivante (→)" aria-label="Étape suivante"><ChevronRight size={17} /></button>
            <div className="relative mx-2 flex min-w-0 flex-1 items-center">
                <input
              type="range" min={0} max={p.last} value={p.step}
              onChange={(e) => p.go(+e.target.value)}
              aria-label="Position dans l'exécution"
              className="viz-range w-full min-w-0"
              style={{ "--fill": `${(p.step / Math.max(1, p.last)) * 100}%` } as React.CSSProperties}
            />
                {mark != null && p.last > 0 && (
                  <span
                    className="pointer-events-none absolute top-1/2 h-3 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-bad"
                    style={{ left: `calc(7px + (100% - 14px) * ${mark / p.last})` }}
                  />
                )}
              </div>
            <span className="w-16 text-right font-mono text-[11.5px] tabular-nums text-muted">{p.step} / {p.last}</span>
            <button
              className="h-9 w-12 rounded-md font-mono text-xs text-muted transition hover:bg-elev hover:text-fg"
              onClick={() => p.setSpeed(SPEEDS[(SPEEDS.indexOf(p.speed) + 1) % SPEEDS.length])}
              title="Vitesse de lecture"
            >
              ×{String(p.speed).replace(".", ",")}
            </button>
          </div>
        </div>
        <div className={cx("grid min-w-0 content-start border-t border-border @2xl:grid-cols-[1.35fr_1fr] @4xl:grid-cols-1 @4xl:border-l @4xl:border-t-0", big && "max-h-[42vh] overflow-y-auto @4xl:max-h-none")}>
          <CodePanel code={code} line={s.line} />
          <div className="min-w-0 border-t border-border px-3 py-2.5 @2xl:border-l @2xl:border-t-0 @4xl:border-l-0 @4xl:border-t">
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono text-[12.5px]">
              {s.vars.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted">{k}</dt>
                  <dd className="truncate tabular-nums" title={v}>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 min-h-[3.9em] text-[13px] leading-snug" aria-live={p.playing ? "off" : "polite"}>{s.note}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Réglages
export function Range({ label, value, min, max, step = 1, onChange, show = true }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; show?: boolean }) {
  return (
    <label className="flex items-center gap-2">
      <span className="font-mono">{label}{show && ` = ${value}`}</span>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(+e.target.value)}
        className="viz-range w-20"
        style={{ "--fill": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}
      />
    </label>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-md border border-border bg-elev p-0.5">
      {options.map(([v, l]) => (
        <button key={v} aria-pressed={v === value} onClick={() => onChange(v)} className={cx("rounded px-2 py-1 transition", v === value ? "bg-panel text-fg shadow-sm" : "hover:text-fg")}>
          {l}
        </button>
      ))}
    </div>
  );
}
