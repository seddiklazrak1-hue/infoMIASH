"use client";

import { useState } from "react";
import type { TraceOutput } from "@/lib/types";
import { MEMORY_EXAMPLES } from "@/lib/viz/memory-examples";
import traces from "@/lib/viz/memory-traces.json";
import { VIZ } from "@/lib/viz/registry";
import { MemoryPlayer } from "../MemoryPlayer";
import { Segmented } from "../Shell";

type Id = (typeof MEMORY_EXAMPLES)[number]["id"];
const TRACES = traces as unknown as Record<Id, TraceOutput>;

export default function Memoire() {
  const [id, setId] = useState<Id>("alias");
  const ex = MEMORY_EXAMPLES.find((e) => e.id === id)!;
  return (
    <MemoryPlayer
      key={id}
      title={VIZ.memoire.title}
      code={ex.code}
      language="python"
      trace={TRACES[id]}
      controls={<Segmented label="Exemple" value={id} options={MEMORY_EXAMPLES.map((e) => [e.id, e.label] as [Id, string])} onChange={setId} />}
    />
  );
}
