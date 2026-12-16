import { Lab } from "@/components/viz/Lab";

export const metadata = { title: "Labo 3D · Révis'Code" };

export default function LabPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-8">
      <h1 className="text-xl font-semibold tracking-tight">Labo 3D</h1>
      <p className="mb-5 mt-1 max-w-2xl text-sm text-muted">
        Les algorithmes du cours, à manipuler. Lancez la lecture, ou faites glisser la barre de progression : le code, les variables et la scène avancent ensemble.
      </p>
      <Lab />
    </div>
  );
}
