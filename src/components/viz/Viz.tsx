"use client";

import dynamic from "next/dynamic";
import type { VizId } from "@/lib/viz/registry";

// three.js n'est téléchargé que sur les pages qui affichent une animation.
const loading = () => <div className="my-5 h-[560px] animate-pulse rounded-lg border border-border bg-elev/50" aria-label="Chargement de l'animation 3D" />;
const SCENES: Record<VizId, React.ComponentType> = {
  memoire: dynamic(() => import("./scenes/Memoire"), { ssr: false, loading }),
  matrice: dynamic(() => import("./scenes/Matrice"), { ssr: false, loading }),
  cube: dynamic(() => import("./scenes/Cube"), { ssr: false, loading }),
  tri: dynamic(() => import("./scenes/Tri"), { ssr: false, loading }),
  fibo: dynamic(() => import("./scenes/Fibo"), { ssr: false, loading }),
  graphe: dynamic(() => import("./scenes/Graphe"), { ssr: false, loading }),
};

export function Viz({ id }: { id: VizId }) {
  const Scene = SCENES[id];
  return <Scene />;
}
