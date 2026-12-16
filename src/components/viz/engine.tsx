"use client";

import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { useTheme } from "../ThemeProvider";

export type Vec3 = [number, number, number];

const DARK = {
  idle: "#525a70", ghost: "#2a2e39", text: "#f2f3f7", dim: "#9aa0ae", onColor: "#0c0d10",
  accent: "#7b83eb", warn: "#fbbf24", ok: "#4ade80", hot: "#fb7185", edge: "#6a7288", ground: 0.45,
};
const LIGHT: typeof DARK = {
  idle: "#d3d7e2", ghost: "#dfe2ea", text: "#16171a", dim: "#5d626d", onColor: "#ffffff",
  accent: "#5e6ad2", warn: "#e08a00", ok: "#1ba653", hot: "#e11d48", edge: "#aab0be", ground: 0.16,
};
export function usePalette() {
  return useTheme().theme === "dark" ? DARK : LIGHT;
}

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------------------------------------------------------------- Ressorts
/** Ressort amorti : raideur K, léger rebond. Intégré par sous-pas fixes, donc identique à 60 ou 120 Hz. */
const K = 190;
const C = 21;
const SUB = 1 / 240;
export function spring(x: THREE.Vector3, v: THREE.Vector3, target: THREE.Vector3, dt: number, k = K, c = C): boolean {
  if (reducedMotion()) {
    x.copy(target);
    return false;
  }
  let left = Math.min(dt, 1 / 20);
  while (left > 0) {
    const h = Math.min(left, SUB);
    v.x += (k * (target.x - x.x) - c * v.x) * h;
    v.y += (k * (target.y - x.y) - c * v.y) * h;
    v.z += (k * (target.z - x.z) - c * v.z) * h;
    x.addScaledVector(v, h);
    left -= h;
  }
  if (x.distanceToSquared(target) < 1e-6 && v.lengthSq() < 1e-5) {
    x.copy(target);
    v.set(0, 0, 0);
    return false;
  }
  return true;
}

const BOX = new RoundedBoxGeometry(1, 1, 1, 4, 0.09);
const SPHERE = new THREE.SphereGeometry(0.5, 40, 28);
const TMP = new THREE.Vector3();
const COL = new THREE.Color();

interface BodyProps {
  position: Vec3;
  /** Largeur, hauteur, profondeur. Le pivot est au centre de la base. */
  size?: Vec3;
  color: string;
  /** Intensité lumineuse propre (0 = mat). */
  glow?: number;
  opacity?: number;
  hidden?: boolean;
  shape?: "box" | "sphere";
  /** Décrit une courbe en se déplaçant : vers le haut (y) ou vers la caméra (z). */
  arc?: Vec3;
  interactive?: boolean;
  castShadow?: boolean;
  /** Suit le sommet de l'objet. */
  top?: React.ReactNode;
  children?: React.ReactNode;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
  onPointerDown?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerMove?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerUp?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerEnter?: (e: ThreeEvent<PointerEvent>) => void;
}

/** Objet animé : il suffit de changer ses props, il rejoint sa cible avec un ressort. */
export function Body({
  position, size = [1, 1, 1], color, glow = 0, opacity = 1, hidden = false, shape = "box", arc, interactive, castShadow = true, top, children,
  onClick, onPointerDown, onPointerMove, onPointerUp, onPointerEnter,
}: BodyProps) {
  const group = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshPhysicalMaterial>(null);
  const topRef = useRef<THREE.Group>(null);
  const hover = useRef(false);
  const s = useRef<{ p: THREE.Vector3; pv: THREE.Vector3; d: THREE.Vector3; dv: THREE.Vector3; s: THREE.Vector3; sv: THREE.Vector3 } | null>(null);
  const invalidate = useThree((st) => st.invalidate);

  useFrame((_, dt) => {
    const g = group.current;
    const m = mesh.current;
    const mt = mat.current;
    if (!g || !m || !mt) return;
    if (!s.current) {
      s.current = {
        p: new THREE.Vector3(...position), pv: new THREE.Vector3(),
        d: new THREE.Vector3(...size), dv: new THREE.Vector3(),
        s: new THREE.Vector3(0, 0, 0), sv: new THREE.Vector3(),
      };
      mt.color.set(color);
    }
    const st = s.current;
    let moving = spring(st.p, st.pv, TMP.set(...position), dt);
    moving = spring(st.d, st.dv, TMP.set(...size), dt) || moving;
    const sc = hidden ? 0 : hover.current && interactive ? 1.07 : 1;
    moving = spring(st.s, st.sv, TMP.set(sc, 0, 0), dt) || moving;

    g.position.copy(st.p);
    if (arc) {
      const far = Math.min(1, Math.hypot(position[0] - st.p.x, position[2] - st.p.z, position[1] - st.p.y) / 1.2);
      g.position.x += arc[0] * far;
      g.position.y += arc[1] * far;
      g.position.z += arc[2] * far;
    }
    const k = Math.max(0.0001, st.s.x);
    g.scale.setScalar(k);
    g.visible = st.s.x > 0.01;
    m.scale.set(Math.max(0.01, st.d.x), Math.max(0.01, st.d.y), Math.max(0.01, st.d.z));
    m.position.y = st.d.y / 2;
    if (topRef.current) topRef.current.position.y = st.d.y + 0.012;

    const a = 1 - Math.exp(-14 * Math.min(dt, 0.05));
    COL.set(color);
    mt.color.lerp(COL, a);
    mt.emissive.copy(mt.color);
    const g0 = glow + (hover.current && interactive ? 0.18 : 0);
    mt.emissiveIntensity += (g0 - mt.emissiveIntensity) * a;
    mt.opacity += (opacity - mt.opacity) * a;
    if (Math.abs(g0 - mt.emissiveIntensity) > 0.004 || Math.abs(opacity - mt.opacity) > 0.004) moving = true;
    if (Math.abs(mt.color.r - COL.r) + Math.abs(mt.color.g - COL.g) + Math.abs(mt.color.b - COL.b) > 0.01) moving = true;
    if (moving) invalidate();
  });

  const setHover = (h: boolean) => {
    hover.current = h;
    document.body.style.cursor = h ? "pointer" : "";
    invalidate();
  };
  useEffect(() => () => void (document.body.style.cursor = ""), []);

  return (
    <group ref={group} scale={0.0001}>
      <mesh
        ref={mesh}
        geometry={shape === "sphere" ? SPHERE : BOX}
        castShadow={castShadow && opacity === 1}
        receiveShadow={opacity === 1}
        raycast={interactive && !hidden ? THREE.Mesh.prototype.raycast : () => null}
        onClick={onClick && ((e) => { if (e.delta < 6) { e.stopPropagation(); onClick(e); } })}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerOver={interactive ? (e) => { e.stopPropagation(); setHover(true); onPointerEnter?.(e); } : undefined}
        onPointerOut={interactive ? () => setHover(false) : undefined}
      >
        <meshPhysicalMaterial ref={mat} roughness={0.38} clearcoat={0.5} clearcoatRoughness={0.3} transparent={opacity < 1} depthWrite={opacity === 1} />
      </mesh>
      {top && <group ref={topRef}>{top}</group>}
      {children}
    </group>
  );
}

// ---------------------------------------------------------------- Texte
const textures = new Map<string, { tex: THREE.CanvasTexture; ratio: number }>();
function textTexture(text: string, color: string) {
  const key = `${color}|${text}`;
  const hit = textures.get(key);
  if (hit) return hit;
  const H = 128;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const family = getComputedStyle(document.body).getPropertyValue("--font-geist-mono") || "monospace";
  const font = `600 ${H * 0.72}px ${family}, ui-monospace, Menlo, monospace`;
  ctx.font = font;
  canvas.width = Math.ceil(ctx.measureText(text).width) + 16;
  canvas.height = H;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, H / 2 + 4);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const val = { tex, ratio: canvas.width / H };
  textures.set(key, val);
  return val;
}

/** Texte net dessiné sur un petit canvas (aucune police à télécharger). `billboard` : toujours face à la caméra. */
export function Label({ text, color, size = 0.5, position, flat, billboard }: { text: string; color: string; size?: number; position?: Vec3; flat?: boolean; billboard?: boolean }) {
  const { tex, ratio } = useMemo(() => textTexture(text, color), [text, color]);
  const scale: Vec3 = [size * ratio, size, 1];
  if (billboard)
    return (
      <sprite position={position} scale={scale} raycast={() => null} renderOrder={5}>
        <spriteMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
      </sprite>
    );
  return (
    <mesh position={position} rotation={flat ? [-Math.PI / 2, 0, 0] : [0, 0, 0]} scale={scale} raycast={() => null}>
      <planeGeometry />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}

// ---------------------------------------------------------------- Scène
export interface Frame {
  /** Largeur et hauteur à faire tenir dans le cadre. */
  w: number;
  h: number;
  target?: Vec3;
  /** Direction de la caméra vue depuis la cible. */
  dir?: Vec3;
}

function Rig({ frame, recenter, zoom, pan }: { frame: Frame; recenter: number; zoom: boolean; pan: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const invalidate = useThree((s) => s.invalidate);
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const goal = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const first = useRef(true);
  const asked = useRef(recenter);
  const { w, h, target = [0, 0, 0], dir = [0.5, 0.9, 1.2] } = frame;
  const [tx, ty, tz] = target;
  const [dx, dy, dz] = dir;

  useEffect(() => {
    const t = new THREE.Vector3(tx, ty, tz);
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(h / 2 / tan, w / 2 / tan / aspect) * 1.08;
    // Seul « Recentrer » ramène l'angle d'origine ; sinon on garde celui choisi par l'utilisateur.
    const keep = !first.current && asked.current === recenter && controls.current;
    asked.current = recenter;
    const from = keep ? camera.position.clone().sub(controls.current!.target) : new THREE.Vector3(dx, dy, dz);
    const pos = from.normalize().multiplyScalar(dist).add(t);
    if (first.current || reducedMotion()) {
      first.current = false;
      camera.position.copy(pos);
      camera.lookAt(t);
      controls.current?.target.copy(t);
      controls.current?.update();
    } else goal.current = { pos, target: t };
    invalidate();
  }, [camera, aspect, w, h, tx, ty, tz, dx, dy, dz, recenter, invalidate]);

  useFrame((_, dt) => {
    const g = goal.current;
    const c = controls.current;
    if (!g || !c) return;
    const a = 1 - Math.exp(-7 * Math.min(dt, 0.05));
    camera.position.lerp(g.pos, a);
    c.target.lerp(g.target, a);
    c.update();
    if (camera.position.distanceTo(g.pos) < 0.01) goal.current = null;
    invalidate();
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={pan}
      enableZoom={zoom}
      enableDamping
      dampingFactor={0.07}
      rotateSpeed={0.75}
      maxPolarAngle={pan ? Math.PI * 0.8 : Math.PI * 0.49}
      onStart={() => (goal.current = null)}
    />
  );
}

/** Compile d'avance les shaders des objets encore cachés : sinon leur première apparition fige l'image. */
function Warmup() {
  const n = useRef(0);
  const invalidate = useThree((s) => s.invalidate);
  useFrame(({ gl, scene, camera }) => {
    if (n.current > 3) return;
    n.current++;
    if (n.current === 3) void gl.compileAsync(scene, camera);
    invalidate();
  });
  return null;
}

let holding = false;

/** Au doigt : glisser verticalement fait défiler la page, sauf si l'on tient un objet de la scène. */
function TouchScroll() {
  const get = useThree((s) => s.get);
  useEffect(() => {
    const el = get().gl.domElement;
    const stop = (e: TouchEvent) => holding && e.preventDefault();
    el.addEventListener("touchstart", stop, { passive: false });
    return () => el.removeEventListener("touchstart", stop);
  }, [get]);
  return null;
}

/** Bloque la rotation de la caméra pendant qu'on manipule un objet. */
export function useGrab() {
  const get = useThree((s) => s.get);
  return (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    holding = true;
    const c = get().controls as unknown as { enabled: boolean } | null;
    if (c) c.enabled = false;
    const release = () => {
      holding = false;
      if (c) setTimeout(() => (c.enabled = true), 0);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
  };
}

/** Canvas monté seulement près de l'écran, et redessiné uniquement quand quelque chose bouge. */
export function Stage({ frame, recenter, zoom, floor = true, children }: { frame: Frame; recenter: number; zoom: boolean; /** Faux : scène verticale, sans sol, déplaçable au clic droit. */ floor?: boolean; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const pal = usePalette();
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "300px" });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={box} className="viz-stage absolute inset-0">
      {near && (
        <Canvas
          frameloop="demand"
          shadows="percentage"
          dpr={[1, 2]}
          camera={{ fov: 32, near: 0.1, far: 200 }}
          gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping }}
        >
          <ambientLight intensity={0.55} />
          <directionalLight position={[6, 14, 8]} intensity={2.1} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}>
            <orthographicCamera attach="shadow-camera" args={[-13, 13, 13, -13, 0.1, 50]} />
          </directionalLight>
          <Environment resolution={128} frames={1}>
            <Lightformer intensity={1.6} position={[0, 6, 2]} scale={[12, 4, 1]} rotation-x={Math.PI / 2} />
            <Lightformer intensity={0.9} position={[-7, 2, 3]} scale={[4, 6, 1]} rotation-y={Math.PI / 2} />
            <Lightformer intensity={0.7} position={[7, 2, 3]} scale={[4, 6, 1]} rotation-y={-Math.PI / 2} color="#b9c0ff" />
          </Environment>
          {floor && (
            <mesh rotation-x={-Math.PI / 2} position-y={-0.02} receiveShadow raycast={() => null}>
              <planeGeometry args={[80, 80]} />
              <shadowMaterial transparent opacity={pal.ground} />
            </mesh>
          )}
          {children}
          <TouchScroll />
          <Warmup />
          <Rig frame={frame} recenter={recenter} zoom={zoom} pan={!floor} />
        </Canvas>
      )}
    </div>
  );
}
