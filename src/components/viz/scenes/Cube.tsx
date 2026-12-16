"use client";

import { useMemo, useState } from "react";
import { VIZ } from "@/lib/viz/registry";
import { CUBE_CODE, traceCube } from "@/lib/viz/traces";
import { Body, Label, usePalette } from "../engine";
import { Range, usePlayer, VizShell } from "../Shell";

export default function Cube() {
  const [n, setN] = useState(3);
  const [gap, setGap] = useState(60);
  const steps = useMemo(() => traceCube(n), [n]);
  const player = usePlayer(steps.length, 480);
  const spread = 1 + (gap / 100) * 2.6;
  const depth = (n - 1) * spread;

  return (
    <VizShell
      title={VIZ.cube.title}
      hint="Écartez les couches avec le curseur · cliquez sur une case pour sauter à son affectation · tournez le cube"
      code={CUBE_CODE}
      steps={steps}
      player={player}
      frame={{ w: n * 0.75 + depth * 0.85 + 2.2, h: n * 1.15 + depth * 0.45 + 1.2, target: [0, n / 2, 0], dir: [-1.3, 0.75, 1] }}
      controls={
        <>
          <Range label="n" value={n} min={2} max={4} onChange={(v) => { player.reset(); setN(v); }} />
          <Range label="écarter" value={gap} min={0} max={100} onChange={setGap} show={false} />
        </>
      }
    >
      <Scene n={n} spread={spread} filled={steps[player.step].filled} end={player.step === player.last} onSeek={(v) => player.go(v)} />
    </VizShell>
  );
}

function Scene({ n, spread, filled, end, onSeek }: { n: number; spread: number; filled: number; end: boolean; onSeek: (v: number) => void }) {
  const pal = usePalette();
  const cells = [];
  for (let c = 0; c < n; c++) for (let l = 0; l < n; l++) for (let k = 0; k < n; k++) cells.push({ c, l, k, v: c * n * n + l * n + k + 1 });
  const cur = end || filled === 0 ? null : cells[filled - 1];
  // Couche 0 devant, lignes du haut vers le bas, colonnes de gauche à droite.
  const X = (k: number) => k - (n - 1) / 2;
  const Y = (l: number) => n - 1 - l;
  const Z = (c: number) => ((n - 1) / 2 - c) * spread;

  return (
    <>
      {cells.map(({ c, l, k, v }) => {
        const on = v <= filled;
        const here = cur?.v === v;
        const color = here ? pal.warn : !on ? pal.idle : c === cur?.c && l === cur.l ? pal.accent : [pal.accent, pal.ok, pal.hot, pal.warn][c];
        const s = on ? 0.93 : 0.26;
        const half = s / 2;
        const t = String(v);
        return (
          <Body
            key={`${n}-${v}`}
            position={[X(k), Y(l) + (on ? 0.04 : 0.37), Z(c)]}
            size={[s, s, s]}
            color={color}
            glow={here ? 0.45 : 0}
            interactive
            onClick={() => onSeek(v)}
            top={on && <Label flat text={t} color={pal.onColor} size={0.5} />}
          >
            {on && (
              <>
                <Label text={t} color={pal.onColor} size={0.5} position={[0, half, half + 0.012]} />
                <group rotation-y={-Math.PI / 2} position={[-half - 0.012, half, 0]}>
                  <Label text={t} color={pal.onColor} size={0.5} />
                </group>
                <group rotation-y={Math.PI / 2} position={[half + 0.012, half, 0]}>
                  <Label text={t} color={pal.onColor} size={0.5} />
                </group>
              </>
            )}
          </Body>
        );
      })}
      {Array.from({ length: n }, (_, c) => (
        <Body key={`c${c}`} position={[X(0) - 0.3, n + 0.42, Z(c)]} size={[0.01, 0.01, 0.01]} color={pal.accent} castShadow={false}>
          <Label billboard text={`c=${c}`} color={cur?.c === c ? pal.warn : pal.dim} size={0.42} />
        </Body>
      ))}
    </>
  );
}
