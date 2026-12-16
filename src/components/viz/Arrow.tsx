"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { spring, type Vec3 } from "./engine";

const N = 18;
const SEG = new THREE.CylinderGeometry(1, 1, 1, 8);
const HEAD = new THREE.ConeGeometry(0.13, 0.3, 14);
const UP = new THREE.Vector3(0, 1, 0);
const O = new THREE.Object3D();
const A = new THREE.Vector3();
const B = new THREE.Vector3();
const D = new THREE.Vector3();
const CURVE = new THREE.CubicBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());

/** Flèche courbe d'une variable vers un objet. Ses deux bouts suivent les mêmes ressorts que les blocs. */
export function Arrow({ from, to, color, thick }: { from: Vec3; to: Vec3; color: string; thick?: boolean }) {
  const seg = useRef<THREE.InstancedMesh>(null);
  const head = useRef<THREE.Mesh>(null);
  const st = useRef<{ a: THREE.Vector3; av: THREE.Vector3; b: THREE.Vector3; bv: THREE.Vector3; r: number } | null>(null);
  const invalidate = useThree((s) => s.invalidate);

  useFrame((_, dt) => {
    const m = seg.current;
    if (!m || !head.current) return;
    // La flèche naît à sa source puis s'étire jusqu'à l'objet.
    st.current ??= { a: new THREE.Vector3(...from), av: new THREE.Vector3(), b: new THREE.Vector3(...from), bv: new THREE.Vector3(), r: 0 };
    const s = st.current;
    let moving = spring(s.a, s.av, A.set(...from), dt);
    moving = spring(s.b, s.bv, B.set(...to), dt) || moving;
    const r = thick ? 0.06 : 0.034;
    s.r += (r - s.r) * (1 - Math.exp(-14 * Math.min(dt, 0.05)));
    if (Math.abs(r - s.r) > 0.0005) moving = true;

    const pull = Math.max(0.7, Math.abs(s.b.x - s.a.x) * 0.45);
    CURVE.v0.copy(s.a);
    CURVE.v1.set(s.a.x + pull, s.a.y, s.a.z + 0.5);
    CURVE.v2.set(s.b.x - pull, s.b.y, s.b.z + 0.5);
    CURVE.v3.copy(s.b);
    for (let i = 0; i < N; i++) {
      CURVE.getPoint(i / N, A);
      CURVE.getPoint((i + 1) / N, B);
      D.subVectors(B, A);
      const len = Math.max(0.0001, D.length());
      O.position.copy(A).addScaledVector(D, 0.5);
      O.quaternion.setFromUnitVectors(UP, D.divideScalar(len));
      O.scale.set(s.r, len * 1.06, s.r);
      O.updateMatrix();
      m.setMatrixAt(i, O.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
    head.current.position.copy(s.b).addScaledVector(D, -0.12);
    head.current.quaternion.setFromUnitVectors(UP, D);
    head.current.scale.setScalar(thick ? 1.25 : 1);
    if (moving) invalidate();
  });

  return (
    <>
      <instancedMesh ref={seg} args={[SEG, undefined, N]} frustumCulled={false} raycast={() => null}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={thick ? 0.5 : 0.15} roughness={0.5} />
      </instancedMesh>
      <mesh ref={head} geometry={HEAD} raycast={() => null}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={thick ? 0.5 : 0.15} roughness={0.5} />
      </mesh>
    </>
  );
}
