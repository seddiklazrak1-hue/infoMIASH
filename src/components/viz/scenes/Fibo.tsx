"use client";

import { useMemo, useState } from "react";
import { VIZ } from "@/lib/viz/registry";
import { FIBO_CODE, traceFibo } from "@/lib/viz/traces";
import { Edge } from "../Edge";
import { Body, Label, usePalette, type Vec3 } from "../engine";
import { Range, Segmented, usePlayer, VizShell } from "../Shell";

const W = 1.22;
const H = 1.5;

export default function Fibo() {
  const [n, setN] = useState(4);
  const [mode, setMode] = useState<"naif" | "memo">("naif");
  const [picked, setPicked] = useState<number | null>(null);
  const t = useMemo(() => traceFibo(n, mode === "memo"), [n, mode]);
  const player = usePlayer(t.steps.length, 700);
  const s = t.steps[player.step];
  const pal = usePalette();

  const top = t.depth * H + 0.2;
  const at = (id: number): Vec3 => {
    const c = t.calls[id];
    return [(c.x - t.width / 2) * W + 1.1, top - c.depth * H, -c.depth * 0.22];
  };
  const stackX = (-t.width / 2) * W - 1.5;
  const same = picked === null ? 0 : t.calls.filter((c) => c.n === picked && c.id < s.started).length;
  const started = (id: number) => id < s.started;

  return (
    <VizShell
      title={VIZ.fibo.title}
      hint={picked === null ? "Cliquez sur un appel pour allumer tous les appels identiques · tournez la vue dans le vide" : `fibo(${picked}) : ${same} appel(s) jusqu'ici · recliquez pour éteindre`}
      code={FIBO_CODE[mode]}
      steps={t.steps}
      player={player}
      frame={{ w: t.width * W + 5.6, h: top + 2.2, target: [0, top / 2 + 0.3, 0], dir: [0.18, 0.2, 1.5] }}
      controls={
        <>
          <Segmented label="Version" value={mode} options={[["naif", "Naïf"], ["memo", "Avec mémo"]]} onChange={(m) => { player.reset(); setPicked(null); setMode(m); }} />
          <Range label="n" value={n} min={2} max={6} onChange={(v) => { player.reset(); setPicked(null); setN(v); }} />
        </>
      }
    >
      {t.calls.map((c) => {
        const here = s.current === c.id;
        const done = s.done.includes(c.id);
        const inStack = s.stack.includes(c.id);
        const lit = picked === c.n;
        const p = started(c.id) ? at(c.id) : c.parent === null ? at(c.id) : at(c.parent);
        const color = lit ? pal.hot : here ? pal.warn : done ? pal.ok : pal.accent;
        return (
          <Body
            key={`${mode}${n}-${c.id}`}
            position={p}
            size={[0.98, 0.72, 0.5]}
            color={color}
            glow={lit ? 0.5 : here ? 0.4 : 0}
            opacity={1}
            hidden={!started(c.id)}
            interactive
            onClick={() => setPicked(lit ? null : c.n)}
          >
            <Label text={done ? `${c.value}` : `f(${c.n})`} color={pal.onColor} size={done ? 0.5 : 0.4} position={[0, 0.36, 0.262]} />
            {done && <Label billboard text={`f(${c.n})`} color={pal.dim} size={0.27} position={[0, 0.9, 0.1]} />}
            {inStack && !here && <Label billboard text="attend" color={pal.dim} size={0.22} position={[0, 0.88, 0.1]} />}
          </Body>
        );
      })}
      {t.calls.map((c) => c.parent !== null && (
        <Edge key={`e${mode}${n}-${c.id}`} a={at(c.parent)} b={at(c.id)} dy={0.36} color={s.done.includes(c.id) ? pal.ok : pal.edge} show={started(c.id)} />
      ))}

      {/* Pile d'appels */}
      <Label billboard text="pile" color={pal.dim} size={0.36} position={[stackX, (t.depth + 1) * 0.5 + 0.75, 0.6]} />
      {Array.from({ length: t.depth + 1 }, (_, k) => {
        const id = s.stack[k];
        const on = id !== undefined;
        return (
          <Body key={`s${n}${mode}${k}`} position={[stackX, k * 0.5 + (on ? 0 : 1.1), 0.6]} size={[1.7, 0.42, 0.9]} color={k === s.stack.length - 1 ? pal.warn : pal.idle} glow={k === s.stack.length - 1 ? 0.25 : 0} hidden={!on}>
            {on && <Label text={`f(${t.calls[id].n})`} color={k === s.stack.length - 1 ? pal.onColor : pal.text} size={0.36} position={[0, 0.21, 0.462]} />}
          </Body>
        );
      })}
    </VizShell>
  );
}
