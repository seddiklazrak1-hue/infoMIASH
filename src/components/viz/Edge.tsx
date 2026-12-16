"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import type { Vec3 } from "./engine";

const TUBE = new THREE.CylinderGeometry(1, 1, 1, 10);
const UP = new THREE.Vector3(0, 1, 0);
const A = new THREE.Vector3();
const B = new THREE.Vector3();
const D = new THREE.Vector3();

/** Pose un cylindre entre deux points. */
export function placeTube(m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number) {
  D.subVectors(b, a);
  const len = Math.max(0.001, D.length());
  m.position.copy(a).addScaledVector(D, 0.5);
  m.quaternion.setFromUnitVectors(UP, D.divideScalar(len));
  m.scale.set(r, len, r);
}

/** Lien qui pousse de a vers b quand `show` devient vrai. */
export function Edge({ a, b, dy = 0, color, show }: { a: Vec3; b: Vec3; dy?: number; color: string; show: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const t = useRef(0);
  const invalidate = useThree((s) => s.invalidate);
  useFrame((_, dt) => {
    const m = ref.current;
    if (!m) return;
    const goal = show ? 1 : 0;
    t.current += (goal - t.current) * (1 - Math.exp(-12 * Math.min(dt, 0.05)));
    if (Math.abs(goal - t.current) < 0.002) t.current = goal;
    else invalidate();
    m.visible = t.current > 0.01;
    A.set(...a).y += dy;
    B.set(...b).y += dy;
    B.lerpVectors(A, B, t.current);
    placeTube(m, A, B, 0.035);
  });
  return (
    <mesh ref={ref} geometry={TUBE} raycast={() => null} castShadow>
      <meshStandardMaterial color={color} roughness={0.5} />
    </mesh>
  );
}
