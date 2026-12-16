"use client";

import { Button } from "@/components/ui";

export default function LeaderboardError() {
  return (
    <main className="px-6 py-16 text-center">
      <p className="font-medium">Le classement est momentanément indisponible.</p>
      <p className="mt-1 text-sm text-muted">Vos points sont conservés.</p>
      <Button className="mt-5" onClick={() => location.reload()}>
        Réessayer
      </Button>
    </main>
  );
}
