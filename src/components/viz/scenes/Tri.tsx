"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { Shuffle } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { VIZ } from "@/lib/viz/registry";
import { type Algo, traceTri, TRI_CODE, type TriStep } from "@/lib/viz/traces";
import { Body, Label, useGrab, usePalette } from "../engine";
import { Range, Segmented, usePlayer, VizShell } from "../Shell";

const VMAX = 12;
const UNIT = 0.36;
const P = 1.12;
const rnd = () => 1 + Math.floor(Math.random() * VMAX);

export default function Tri() {
  const [algo, setAlgo] = useState<Algo>("selection");
  const [values, setValues] = useState([8, 3, 11, 5, 1, 9, 6]);
  const steps = useMemo(() => traceTri(values, algo), [values, algo]);
  const player = usePlayer(steps.length, 620);
  const n = values.length;

  return (
    <VizShell
      title={VIZ.tri.title}
      hint="Attrapez une barre et tirez vers le haut ou le bas pour changer sa valeur · tournez la vue dans le vide"
      code={TRI_CODE[algo]}
      steps={steps}
      player={player}
      frame={{ w: n * P + 2, h: VMAX * UNIT + 2.6, target: [0, VMAX * UNIT * 0.42, 0], dir: [0.3, 0.55, 1.5] }}
      controls={
        <>
          <Segmented label="Algorithme" value={algo} options={[["selection", "Sélection"], ["bulles", "Bulles"]]} onChange={(a) => { player.reset(); setAlgo(a); }} />
          <Range label="n" value={n} min={3} max={10} onChange={(k) => { player.reset(); setValues((v) => (k <= v.length ? v.slice(0, k) : [...v, ...Array.from({ length: k - v.length }, rnd)])); }} />
          <button className="flex items-center gap-1.5 hover:text-fg" onClick={() => { player.reset(); setValues(values.map(rnd)); }}>
            <Shuffle size={13} /> Mélanger
          </button>
        </>
      }
    >
      <Scene
        values={values}
        step={steps[player.step]}
        onGrab={player.reset}
        onValue={(id, v) => setValues((l) => (l[id] === v ? l : l.map((x, i) => (i === id ? v : x))))}
      />
    </VizShell>
  );
}

const PLANE = new THREE.Plane();
const HIT = new THREE.Vector3();

function Scene({ values, step, onGrab, onValue }: { values: number[]; step: TriStep; onGrab: () => void; onValue: (id: number, v: number) => void }) {
  const pal = usePalette();
  const grab = useGrab();
  const drag = useRef<{ id: number; y: number; v: number } | null>(null);
  const n = values.length;
  const X = (p: number) => (p - (n - 1) / 2) * P;
  const pos = new Map(step.order.map((id, p) => [id, p]));

  // Hauteur pointée sur le plan vertical de la barre, face à la caméra.
  const heightAt = (e: ThreeEvent<PointerEvent>) => {
    const d = e.camera.getWorldDirection(HIT).setY(0).normalize().negate();
    PLANE.setFromNormalAndCoplanarPoint(d, e.object.getWorldPosition(new THREE.Vector3()));
    return e.ray.intersectPlane(PLANE, HIT)?.y ?? null;
  };

  return (
    <>
      {values.map((v, id) => {
        const p = pos.get(id)!;
        const cmp = step.compare.includes(p);
        const isMin = step.min === p;
        const color = step.swap && cmp ? pal.hot : isMin ? pal.hot : cmp ? pal.warn : step.sorted.includes(p) ? pal.ok : pal.accent;
        // Pendant un échange, l'une passe devant et l'autre derrière.
        const front = step.swap && cmp ? (p === Math.min(...step.compare) ? 1 : -1) : 0;
        return (
          <Body
            key={id}
            position={[X(p), cmp && !step.swap ? 0.22 : 0, 0]}
            size={[0.88, 0.2 + v * UNIT, 0.88]}
            color={color}
            glow={cmp || isMin ? 0.3 : 0}
            arc={[0, 0, front * 1.25]}
            interactive
            onPointerDown={(e) => {
              grab(e);
              onGrab();
              const y = heightAt(e);
              if (y !== null) drag.current = { id, y, v };
            }}
            onPointerMove={(e) => {
              const g = drag.current;
              if (g?.id !== id) return;
              const y = heightAt(e);
              if (y !== null) onValue(id, Math.max(1, Math.min(VMAX, Math.round(g.v + (y - g.y) / UNIT))));
            }}
            onPointerUp={() => (drag.current = null)}
            top={<Label billboard text={String(v)} color={pal.text} size={0.52} position={[0, 0.34, 0]} />}
          />
        );
      })}
      {values.map((_, p) => {
        const tag = step.min === p ? "min" : step.sorted.includes(p) ? "✓" : "";
        return <Label key={p} flat text={tag || String(p)} color={tag === "min" ? pal.hot : tag ? pal.ok : pal.dim} size={0.4} position={[X(p), 0.01, 1.05]} />;
      })}
      <Label flat text="indices" color={pal.dim} size={0.28} position={[X(0) - 1.25, 0.01, 1.05]} />
    </>
  );
}
