"use client";

import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { VIZ } from "@/lib/viz/registry";
import { GRAPHE_CODE, type GrapheStep, type Parcours, traceGraphe } from "@/lib/viz/traces";
import { placeTube } from "../Edge";
import { Body, Label, useGrab, usePalette, type Vec3 } from "../engine";
import { Segmented, usePlayer, VizShell } from "../Shell";

const HOME: Record<number, Vec3> = {
  1: [0, 4.9, 0], 2: [-2.2, 3.7, 0.9], 3: [2.1, 3.8, 0.6], 4: [-3.3, 2, -0.6],
  5: [-0.9, 2.1, 1.3], 6: [1.5, 2, -1], 7: [3.5, 2.1, 0.9], 8: [0.3, 0.7, 0],
};
const NODES = Object.keys(HOME).map(Number);
const EDGES: [number, number][] = [[1, 2], [1, 3], [2, 4], [2, 5], [3, 6], [3, 7], [5, 8], [6, 8], [5, 6]];
const R = 0.95;

export default function Graphe() {
  const [mode, setMode] = useState<Parcours>("largeur");
  const [depart, setDepart] = useState(1);
  const steps = useMemo(() => traceGraphe(EDGES, depart, mode), [depart, mode]);
  const player = usePlayer(steps.length, 850);

  return (
    <VizShell
      title={VIZ.graphe.title}
      hint="Attrapez un sommet et secouez-le · cliquez dessus pour en faire le départ · tournez la vue dans le vide"
      code={GRAPHE_CODE[mode]}
      steps={steps}
      player={player}
      frame={mode === "largeur" ? { w: 10.4, h: 7.4, target: [0, 2.5, 0], dir: [0.15, 0.25, 1.5] } : { w: 12.4, h: 7.4, target: [1.3, 2.6, 0], dir: [0.15, 0.25, 1.5] }}
      controls={<Segmented label="Parcours" value={mode} options={[["largeur", "Largeur (file)"], ["profondeur", "Profondeur (pile)"]]} onChange={(m) => { player.reset(); setMode(m); }} />}
    >
      <Scene step={steps[player.step]} mode={mode} depart={depart} onStart={(s) => { player.reset(); setDepart(s); }} />
    </VizShell>
  );
}

const BALL = new THREE.SphereGeometry(R / 2, 40, 28);
const TUBE = new THREE.CylinderGeometry(1, 1, 1, 10);
const PLANE = new THREE.Plane();
const V = new THREE.Vector3();
const COL = new THREE.Color();

interface Sim { p: THREE.Vector3; v: THREE.Vector3; f: THREE.Vector3; home: THREE.Vector3 }

function Scene({ step, mode, depart, onStart }: { step: GrapheStep; mode: Parcours; depart: number; onStart: (s: number) => void }) {
  const pal = usePalette();
  const grab = useGrab();
  const invalidate = useThree((s) => s.invalidate);
  const groups = useRef(new Map<number, THREE.Group>());
  const balls = useRef(new Map<number, THREE.Mesh>());
  const tubes = useRef(new Map<string, THREE.Mesh>());
  const sim = useRef<Map<number, Sim> | null>(null);
  const drag = useRef<{ id: number; to: THREE.Vector3; off: THREE.Vector3; moved: boolean } | null>(null);

  const isTree = (a: number, b: number) => step.tree.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const isCur = (a: number, b: number) => !!step.edge && step.edge.includes(a) && step.edge.includes(b);
  const colorOf = (s: number) => (s === step.current ? pal.warn : step.attente.includes(s) ? pal.accent : step.ordre.includes(s) ? pal.ok : pal.idle);

  // Réseau de ressorts : chaque sommet est retenu par sa place d'origine et tiré par ses voisins.
  useFrame((_, dt) => {
    sim.current ??= new Map(NODES.map((s) => [s, { p: new THREE.Vector3(...HOME[s]), v: new THREE.Vector3(), f: new THREE.Vector3(), home: new THREE.Vector3(...HOME[s]) }]));
    const S = sim.current;
    const d = drag.current;
    let energy = d ? 1 : 0;
    let left = Math.min(dt, 1 / 20);
    while (left > 0) {
      const h = Math.min(left, 1 / 240);
      left -= h;
      S.forEach((n) => n.f.subVectors(n.home, n.p).multiplyScalar(70).addScaledVector(n.v, -7));
      for (const [a, b] of EDGES) {
        const na = S.get(a)!;
        const nb = S.get(b)!;
        V.subVectors(nb.p, na.p);
        const len = V.length() || 1;
        const pull = 55 * (len - na.home.distanceTo(nb.home));
        V.multiplyScalar(pull / len);
        na.f.add(V);
        nb.f.sub(V);
      }
      S.forEach((n, id) => {
        if (d?.id === id) {
          // Le sommet tenu suit la main avec un ressort très raide : pas de saccade, pas de retard perceptible.
          n.f.subVectors(d.to, n.p).multiplyScalar(900).addScaledVector(n.v, -58);
        }
        n.v.addScaledVector(n.f, h);
        n.p.addScaledVector(n.v, h);
      });
    }
    const a = 1 - Math.exp(-13 * Math.min(dt, 0.05));
    S.forEach((n, id) => {
      energy += n.v.lengthSq() + n.p.distanceToSquared(n.home);
      groups.current.get(id)?.position.copy(n.p);
      const ball = balls.current.get(id);
      if (!ball) return;
      const m = ball.material as THREE.MeshPhysicalMaterial;
      COL.set(colorOf(id));
      if (Math.abs(m.color.r - COL.r) + Math.abs(m.color.g - COL.g) + Math.abs(m.color.b - COL.b) > 0.01) energy += 1;
      m.color.lerp(COL, a);
      m.emissive.copy(m.color);
      const glow = id === step.current ? 0.45 : 0;
      const size = id === step.current ? 1.22 : 1;
      if (Math.abs(size - ball.scale.x) > 0.002) energy += 1;
      m.emissiveIntensity += (glow - m.emissiveIntensity) * a;
      ball.scale.setScalar(ball.scale.x + (size - ball.scale.x) * a);
    });
    for (const [x, y] of EDGES) {
      const t = tubes.current.get(`${x}-${y}`);
      if (t) placeTube(t, S.get(x)!.p, S.get(y)!.p, isCur(x, y) ? 0.085 : isTree(x, y) ? 0.06 : 0.035);
    }
    if (energy > 1e-5) invalidate();
  });

  const point = (e: ThreeEvent<PointerEvent>) => e.ray.intersectPlane(PLANE, V);

  return (
    <>
      {EDGES.map(([a, b]) => (
        <mesh key={`${a}-${b}`} ref={(m) => void (m ? tubes.current.set(`${a}-${b}`, m) : tubes.current.delete(`${a}-${b}`))} geometry={TUBE} raycast={() => null} castShadow>
          <meshStandardMaterial color={isCur(a, b) ? pal.warn : isTree(a, b) ? pal.ok : pal.edge} emissive={isCur(a, b) ? pal.warn : "#000"} emissiveIntensity={0.4} roughness={0.5} />
        </mesh>
      ))}

      {NODES.map((s) => {
        const on = colorOf(s) !== pal.idle;
        return (
          <group key={s} position={HOME[s]} ref={(g) => void (g ? groups.current.set(s, g) : groups.current.delete(s))}>
            <mesh
              geometry={BALL}
              castShadow
              ref={(m) => void (m ? balls.current.set(s, m) : balls.current.delete(s))}
              onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "grab"; }}
              onPointerOut={() => { if (!drag.current) document.body.style.cursor = ""; }}
              onPointerDown={(e) => {
                grab(e);
                const p = sim.current?.get(s)?.p;
                if (!p) return;
                PLANE.setFromNormalAndCoplanarPoint(e.camera.getWorldDirection(new THREE.Vector3()).negate(), p);
                const hit = point(e);
                if (!hit) return;
                drag.current = { id: s, to: p.clone(), off: p.clone().sub(hit), moved: false };
                document.body.style.cursor = "grabbing";
                invalidate();
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (d?.id !== s) return;
                const hit = point(e);
                if (!hit) return;
                hit.add(d.off);
                if (hit.distanceTo(sim.current!.get(s)!.home) > 0.15) d.moved = true;
                d.to.copy(hit).setY(Math.max(R / 2, hit.y));
                invalidate();
              }}
              onPointerUp={() => {
                const d = drag.current;
                drag.current = null;
                document.body.style.cursor = "";
                if (d && !d.moved) onStart(s);
                invalidate();
              }}
            >
              <meshPhysicalMaterial color={pal.idle} roughness={0.3} clearcoat={0.7} clearcoatRoughness={0.2} />
            </mesh>
            <Billboarded text={String(s)} color={on ? pal.onColor : pal.text} />
            {s === depart && <Label billboard text="départ" color={pal.dim} size={0.32} position={[0, 0.85, 0]} />}
          </group>
        );
      })}

      {/* La structure d'attente : file à l'horizontale, pile d'appels à la verticale. */}
      <Label billboard text={mode === "largeur" ? "file" : "pile"} color={pal.dim} size={0.36} position={mode === "largeur" ? [-3.4, 0.95, 2.6] : [5.7, 5.2, 0]} />
      {NODES.map((s) => {
        const k = step.attente.indexOf(s);
        const on = k >= 0;
        const slot: Vec3 = mode === "largeur" ? [-3.4 + k * 0.95, 0, 2.6] : [5.7, k * 0.58, 0];
        const first = mode === "largeur" ? k === 0 : k === step.attente.length - 1;
        return (
          <Body key={`q${s}`} position={on ? slot : HOME[s]} size={mode === "largeur" ? [0.8, 0.6, 0.6] : [1.5, 0.5, 0.8]} color={first ? pal.warn : pal.accent} hidden={!on} arc={[0, 0.5, 0.6]}>
            <Label text={String(s)} color={pal.onColor} size={0.42} position={[0, mode === "largeur" ? 0.3 : 0.25, mode === "largeur" ? 0.312 : 0.412]} />
          </Body>
        );
      })}
    </>
  );
}

/** Numéro toujours lisible, dessiné par-dessus la boule. */
function Billboarded({ text, color }: { text: string; color: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    const g = ref.current;
    if (!g?.parent) return;
    // Avance le texte vers la caméra, juste devant la surface.
    g.position.copy(camera.position).sub(g.parent.position).setLength(R * 0.66);
  });
  return (
    <group ref={ref}>
      <Label billboard text={text} color={color} size={0.55} />
    </group>
  );
}
