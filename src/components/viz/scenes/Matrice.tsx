"use client";

import { Shuffle } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { MATRICE_CODE, traceMatrice } from "@/lib/viz/traces";
import { VIZ } from "@/lib/viz/registry";
import { Body, Label, useGrab, usePalette } from "../engine";
import { Range, usePlayer, VizShell } from "../Shell";

const MAX = 6;
const START = [
  [1, 0, 0, 3, 0, 0],
  [0, 0, 5, 0, 0, 2],
  [0, 0, 8, 0, 0, 0],
  [4, 0, 0, 0, 7, 0],
  [0, 6, 0, 0, 0, 0],
  [0, 0, 0, 9, 0, 1],
];
const rnd = () => 1 + Math.floor(Math.random() * 9);
const P = 1.14;

export default function Matrice() {
  const [full, setFull] = useState(START);
  const [n, setN] = useState(4);
  const [m, setM] = useState(5);
  const M = useMemo(() => full.slice(0, n).map((r) => r.slice(0, m)), [full, n, m]);
  const steps = useMemo(() => traceMatrice(M), [M]);
  const player = usePlayer(steps.length);

  return (
    <VizShell
      title={VIZ.matrice.title}
      hint="Cliquez sur une case pour changer sa valeur · glissez de case en case pour avancer dans la boucle · tournez la vue dans le vide"
      code={MATRICE_CODE}
      steps={steps}
      player={player}
      frame={{ w: m * P + 5.6, h: Math.max(5.6, n * P + 1.8), target: [1.05, 0, 0.2], dir: [0.12, 1.25, 1] }}
      controls={
        <>
          <Range label="n" value={n} min={2} max={MAX} onChange={(v) => { player.reset(); setN(v); }} />
          <Range label="m" value={m} min={2} max={MAX} onChange={(v) => { player.reset(); setM(v); }} />
          <button
            className="flex items-center gap-1.5 hover:text-fg"
            onClick={() => { player.reset(); setFull(full.map((r) => r.map(() => (Math.random() < 0.32 ? rnd() : 0)))); }}
          >
            <Shuffle size={13} /> Mélanger
          </button>
        </>
      }
    >
      <Scene
        M={M}
        step={steps[player.step]}
        onEdit={(i, j) => {
          player.reset();
          setFull(full.map((r, a) => (a === i ? r.map((v, b) => (b === j ? (v ? 0 : rnd()) : v)) : r)));
        }}
        onSeek={(i, j) => player.go(steps.findIndex((s) => s.i === i && s.j === j))}
      />
    </VizShell>
  );
}

function Scene({ M, step, onEdit, onSeek }: { M: number[][]; step: ReturnType<typeof traceMatrice>[number]; onEdit: (i: number, j: number) => void; onSeek: (i: number, j: number) => void }) {
  const pal = usePalette();
  const n = M.length;
  const m = M[0].length;
  const grabbed = useRef<{ i: number; j: number; moved: boolean } | null>(null);
  const grab = useGrab();
  const X = (j: number) => (j - (m - 1) / 2) * P;
  const Z = (i: number) => (i - (n - 1) / 2) * P;
  const { i, j } = step;

  const cells = M.flatMap((r, a) => r.map((v, b) => ({ a, b, v })));
  const nonZero = cells.filter((c) => c.v);
  const rank = new Map(nonZero.map((c, k) => [`${c.a},${c.b}`, k]));
  const seen = (a: number, b: number) => step.line === 8 || (i !== null && (a < i || (a === i && j !== null && b <= j)));
  const shelfX = (m * P) / 2 + 1.75;
  const perCol = Math.max(7, n + 3);

  return (
    <>
      {/* Deux rails : i avance lentement, j balaie toute la ligne à chaque tour. */}
      <Body position={[0, 0, Z(i ?? 0)]} size={[m * P + 0.5, 0.07, P]} color={pal.accent} glow={0.5} opacity={0.4} hidden={i === null} castShadow={false}>
        <Label billboard text={`i=${i ?? 0}`} color={pal.accent} size={0.5} position={[-(m * P) / 2 - 0.75, 0.3, 0]} />
      </Body>
      <Body position={[X(j ?? 0), 0.02, 0]} size={[P, 0.07, n * P + 0.5]} color={pal.warn} glow={0.5} opacity={0.35} hidden={j === null} castShadow={false}>
        <Label billboard text={`j=${j ?? 0}`} color={pal.warn} size={0.5} position={[0, 0.3, (n * P) / 2 + 0.65]} />
      </Body>

      {cells.map(({ a, b, v }) => {
        const here = a === i && b === j;
        const done = seen(a, b);
        const color = here ? pal.warn : v ? (done ? pal.ok : pal.accent) : pal.idle;
        return (
          <Body
            key={`${a}-${b}`}
            position={[X(b), here ? 0.5 : 0.1, Z(a)]}
            size={[0.96, v ? 0.35 + v * 0.07 : 0.22, 0.96]}
            color={color}
            glow={here ? 0.4 : 0}
            interactive
            onPointerDown={(e) => { grab(e); (e.target as Element).releasePointerCapture(e.pointerId); grabbed.current = { i: a, j: b, moved: false }; }}
            onPointerEnter={(e) => {
              const g = grabbed.current;
              if (!g || !(e.nativeEvent as PointerEvent).buttons) return void (grabbed.current = null);
              if (g.i !== a || g.j !== b || g.moved) { g.moved = true; onSeek(a, b); }
            }}
            onPointerUp={(e) => {
              const g = grabbed.current;
              grabbed.current = null;
              if (g && !g.moved && g.i === a && g.j === b) { e.stopPropagation(); onEdit(a, b); }
            }}
            top={<Label flat text={String(v)} color={v || here ? pal.onColor : pal.dim} size={0.62} />}
          />
        );
      })}

      <Label billboard text="d = {" color={pal.dim} size={0.45} position={[shelfX, 0.3, (-perCol / 2) * 0.72 - 0.25]} />
      {cells.map(({ a, b, v }) => {
        const k = rank.get(`${a},${b}`);
        const stored = k !== undefined && k < step.stored;
        const col = Math.floor((k ?? 0) / perCol);
        const fresh = stored && k === step.stored - 1 && step.line === 7;
        return (
          <Body
            key={`d${a}-${b}`}
            position={stored ? [shelfX + col * 2.1, 0, ((k % perCol) - perCol / 2 + 0.6) * 0.72] : [X(b), 0.9, Z(a)]}
            size={[1.95, 0.22, 0.6]}
            color={pal.ok}
            glow={fresh ? 0.45 : 0}
            hidden={!stored}
            arc={[0, 1.5, 0]}
            top={<Label flat text={`(${a},${b}): ${v}`} color={pal.onColor} size={0.42} />}
          />
        );
      })}
    </>
  );
}
