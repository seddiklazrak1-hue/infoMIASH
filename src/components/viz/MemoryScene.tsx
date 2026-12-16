"use client";

import { type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { TraceVal } from "@/lib/types";
import { entries, inline, type MemStep, type MemTrace } from "@/lib/viz/memory";
import { Arrow } from "./Arrow";
import { Body, type Frame, Label, useGrab, usePalette, type Vec3 } from "./engine";

// Plan vertical face à la caméra : les variables à gauche, les objets à droite.
// L'axe y descend pendant le calcul, il est retourné à l'affichage.

interface Cell {
  key: string;
  x: number;
  y: number;
  w: number;
  text: string | null;
  ref: string | null;
  tag: string | null;
  owner: string | null;
  /** Case d'une colonne : son nom se lit à gauche, pas au-dessus. */
  side: boolean;
}
interface Layout {
  cells: Cell[];
  titles: { key: string; x: number; y: number; text: string; strong?: boolean; right?: boolean }[];
  anchors: Map<string, [number, number]>;
  w: number;
  h: number;
}

const VAR_X = 2.5;
const VAR_W = 2.5;
const HEAP_X = 7.2;
const GAP = 0.08;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const widthFor = (texts: string[], min = 0.95) => clamp(0.42 + 0.215 * Math.max(0, ...texts.map((t) => t.length)), min, 3.6);
const PRETTY: Record<string, string> = { list: "liste", tuple: "tuple", set: "ensemble", frozenset: "ensemble", dict: "dictionnaire" };

function layout(s: MemStep, offsets: Map<string, [number, number]>): Layout {
  const { frames, heap } = s.t;
  const cells: Cell[] = [];
  const titles: Layout["titles"] = [];
  const anchors = new Map<string, [number, number]>();
  let right = VAR_X + VAR_W;

  const cell = (key: string, x: number, y: number, w: number, v: TraceVal, tag: string | null, owner: string | null, side: boolean) => {
    const text = inline(v, heap);
    cells.push({ key, x, y, w, text, ref: text === null ? v[1] : null, tag, owner, side });
    right = Math.max(right, x + w);
  };

  let y = 0;
  const roots: string[] = [];
  frames.forEach((f, i) => {
    const active = i === frames.length - 1;
    titles.push({ key: `f${i}`, x: VAR_X + VAR_W, y: y + 0.25, text: f.fn, strong: active, right: true });
    y += 0.62;
    // Les appels en attente sont repliés quand la pile devient haute.
    const vars = active || frames.length <= 3 ? f.vars.slice(0, 12) : f.vars.slice(0, 1);
    for (const [n, v] of vars) {
      cell(`#${i}.${n}`, VAR_X, y, VAR_W, v, n, null, true);
      if (inline(v, heap) === null) roots.push(v[1]);
      y += 0.98;
    }
    y += 0.35;
  });
  const left = y;

  /** Place un objet et ce qu'il contient ; renvoie la hauteur occupée. */
  const place = (id: string, x0: number, y0: number, title: boolean): number => {
    const o = heap[id];
    if (!o || anchors.has(id)) return 0;
    const [ox, oy] = offsets.get(id) ?? [0, 0];
    const x = x0 + ox;
    const top = y0 + oy;
    const items = entries(o);
    const t = title ? 0.5 : 0;
    if (title) titles.push({ key: `o${id}`, x, y: top + 0.2, text: PRETTY[o.n] ?? o.n });
    anchors.set(id, [x - 0.1, top + t + 0.75]);
    if (!items.length) {
      cells.push({ key: `${id}.`, x, y: top + t + 0.3, w: 0.95, text: "vide", ref: null, tag: null, owner: id, side: false });
      right = Math.max(right, x + 1);
      return t + 1.35;
    }
    const nested = items.some(([, v]) => inline(v, heap) === null);
    const pairs = o.k === "dict" || o.k === "obj";
    if (nested || o.k === "obj") {
      const tagW = pairs ? widthFor(items.map(([k]) => k), 0.6) : 0.4;
      const w = nested ? 0.95 : widthFor(items.map(([, v]) => inline(v, heap) ?? ""));
      let h = t;
      for (const [k, v] of items) {
        cell(`${id}.${k}`, x + tagW, top + h + 0.3, w, v, k, id, true);
        const inner = inline(v, heap) === null ? place(v[1], x + tagW + w + 1.5, y0 + h, false) : 0;
        h += Math.max(1.02, inner);
      }
      if (pairs) anchors.set(id, [x + 0.02, top + t + 0.75]);
      return h + 0.4;
    }
    const w = widthFor(items.map(([k, v]) => (pairs && k.length > 7 ? k : (inline(v, heap) ?? ""))));
    const per = Math.max(1, Math.floor(11 / (w + GAP)));
    items.forEach(([k, v], i) => cell(`${id}.${k}`, x + (i % per) * (w + GAP), top + t + 0.3 + Math.floor(i / per) * 1.35, w, v, o.k === "set" ? null : k, id, false));
    if (o.more) titles.push({ key: `m${id}`, x: x + (((items.length - 1) % per) + 1) * (w + GAP), y: top + t + 0.75 + Math.floor((items.length - 1) / per) * 1.35, text: `+${o.more}` });
    return t + Math.ceil(items.length / per) * 1.35;
  };

  let hy = 0.1;
  for (const id of roots) {
    const h = place(id, HEAP_X, hy, true);
    if (h) hy += h + 0.45;
  }
  return { cells, titles, anchors, w: right, h: Math.max(left, hy) };
}

const grid = (v: number, step: number) => Math.ceil(v / step) * step;

/** Cadre de la caméra : le plus grand contenu des dernières étapes, pour éviter les à-coups. */
export function memoryFrame(steps: MemStep[], at: number): Frame {
  let w = 11;
  let h = 5;
  for (let i = Math.max(0, at - 24); i <= at; i++) {
    const l = layout(steps[i], NONE);
    w = Math.max(w, l.w);
    h = Math.max(h, l.h);
  }
  w = grid(w, 2);
  h = grid(h, 2);
  return { w: w + 1.4, h: h + 1.6, target: [w / 2 + 0.2, -h / 2 + 0.2, 0], dir: [-0.22, 0.16, 1] };
}
const NONE = new Map<string, [number, number]>();

export function MemoryScene({ mem, at }: { mem: MemTrace; at: number }) {
  const pal = usePalette();
  const grab = useGrab();
  const [picked, setPicked] = useState<string | null>(null);
  const [offsets, setOffsets] = useState(NONE);
  const drag = useRef<{ id: string; x: number; y: number; ox: number; oy: number; moved: boolean } | null>(null);
  const s = mem.steps[at];
  const L = useMemo(() => layout(s, offsets), [s, offsets]);
  const end = s.t.ev === "end";

  // Point visé dans le plan vertical du tableau.
  const point = (e: ThreeEvent<PointerEvent>) => e.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.3), new THREE.Vector3());

  const colorOf = (c: Cell): [string, number] => {
    if (end && mem.bad.has(c.key)) return [pal.hot, 0.35];
    if (s.t.ev === "error" && !s.oob && s.focus.has(c.key)) return [pal.hot, 0.35];
    if (s.changed.has(c.key) || (c.owner !== null && s.changed.has(c.owner))) return [pal.warn, 0.35];
    if (s.focus.has(c.key)) return [pal.accent, 0.35];
    if (picked && (c.ref === picked || c.owner === picked)) return [pal.ok, 0.25];
    return [pal.idle, 0];
  };

  const oob = s.oob && s.t.heap[s.oob.id] ? s.oob : null;
  const row = oob ? L.cells.filter((c) => c.owner === oob.id) : [];
  const edge = oob && (oob.index < 0 ? row[0] : row.at(-1));
  const dir = oob && oob.index < 0 ? -1 : 1;
  const ghost: Vec3 = !edge
    ? [HEAP_X + 1.6, -1.5, 0]
    : edge.side
      ? [edge.x + edge.w / 2, -edge.y - 0.87 - dir * 1.02, 0.35]
      : [edge.x + edge.w / 2 + dir * (edge.w + GAP), -edge.y - 0.87, 0];

  return (
    <>
      {L.titles.map((t) => {
        const w = t.text.length * 0.17;
        return (
          <Body key={t.key} position={[t.right ? t.x - w / 2 : t.x + w / 2, -t.y - 0.2, 0.1]} size={[0.01, 0.01, 0.01]} color={pal.idle} castShadow={false}>
            <Label text={t.text} color={t.strong ? pal.warn : pal.dim} size={t.strong ? 0.42 : 0.36} position={[0, 0.2, 0]} />
          </Body>
        );
      })}

      {L.cells.map((c) => {
        const [color, glow] = colorOf(c);
        const on = color !== pal.idle;
        const isVar = c.owner === null;
        const text = c.text && c.text.length > 17 ? c.text.slice(0, 16) + "…" : c.text;
        const size = text ? Math.min(0.5, (c.w - 0.14) / (text.length * 0.45 + 0.1)) : 0;
        return (
          <Body
            key={c.key}
            position={[c.x + c.w / 2, -c.y - 0.87, 0]}
            size={[c.w, 0.87, on ? 0.75 : 0.5]}
            color={color}
            glow={glow}
            opacity={c.text === "vide" && c.key.endsWith(".") ? 0.35 : 1}
            interactive
            onPointerDown={(e) => {
              grab(e);
              const p = point(e);
              const id = c.owner;
              const [ox, oy] = (id && offsets.get(id)) || [0, 0];
              if (p) drag.current = { id: id ?? "", x: p.x, y: p.y, ox, oy, moved: false };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d) return;
              const p = point(e);
              if (!p) return;
              if (Math.hypot(p.x - d.x, p.y - d.y) > 0.15) d.moved = true;
              if (d.moved && d.id) setOffsets(new Map(offsets).set(d.id, [d.ox + p.x - d.x, d.oy - (p.y - d.y)]));
            }}
            onPointerUp={() => {
              const d = drag.current;
              drag.current = null;
              const id = c.ref ?? c.owner;
              if (d && !d.moved && id) setPicked(picked === id ? null : id);
            }}
          >
            {text && <Label text={text} color={on ? pal.onColor : pal.text} size={size} position={[0, 0.435, (on ? 0.375 : 0.25) + 0.02]} />}
            {c.ref && (
              <mesh position={[0, 0.435, 0.42]} raycast={() => null}>
                <sphereGeometry args={[0.17, 20, 14]} />
                <meshStandardMaterial color={on ? pal.onColor : pal.accent} />
              </mesh>
            )}
            {c.tag !== null &&
              (c.side ? (
                <Tag text={c.tag} color={isVar ? pal.text : pal.dim} size={isVar ? 0.46 : 0.34} x={-c.w / 2 - 0.12} />
              ) : (
                <Label text={c.tag} color={s.focus.has(c.key) ? pal.accent : pal.dim} size={Math.min(0.3, (c.w + 0.05) / (c.tag.length * 0.45))} position={[0, 1.02, 0.1]} />
              ))}
          </Body>
        );
      })}

      {/* Indice hors limites : une case fantôme à l'endroit visé. */}
      {oob && (
        <Body key="oob" position={ghost} size={[0.95, 0.87, 0.5]} color={pal.hot} glow={0.6} opacity={0.55} castShadow={false}>
          <Label text="?" color={pal.text} size={0.55} position={[0, 0.435, 0.27]} />
          <Label text={String(oob.index)} color={pal.hot} size={0.36} position={edge?.side ? [-0.75, 0.435, 0.1] : [0, 1.04, 0.1]} />
        </Body>
      )}

      {L.cells.map((c) => {
        const to = c.ref && L.anchors.get(c.ref);
        if (!to) return null;
        const hot = picked === c.ref || s.changed.has(c.key);
        const from: Vec3 = [c.x + c.w / 2, -c.y - 0.435, 0.4];
        return <Arrow key={`a${c.key}`} from={from} to={[to[0], -to[1], 0.1]} color={picked === c.ref ? pal.ok : s.changed.has(c.key) ? pal.warn : pal.accent} thick={hot} />;
      })}
    </>
  );
}

/** Nom aligné à droite, contre le bord gauche de la case. */
function Tag({ text, color, size, x }: { text: string; color: string; size: number; x: number }) {
  const t = text.length > 13 ? text.slice(0, 12) + "…" : text;
  const s = Math.min(size, 2.3 / (t.length * 0.45));
  return <Label text={t} color={color} size={s} position={[x - (t.length * 0.44 * s) / 2 - 0.04, 0.435, 0.1]} />;
}
