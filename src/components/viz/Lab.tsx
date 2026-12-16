"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { VIZ, type VizId } from "@/lib/viz/registry";
import { cx } from "../ui";
import { Viz } from "./Viz";

export function Lab() {
  const [id, setId] = useState<VizId>("memoire");
  const v = VIZ[id];
  return (
    <>
      <div role="tablist" aria-label="Animations" className="flex gap-1 overflow-x-auto border-b border-border">
        {(Object.keys(VIZ) as VizId[]).map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={k === id}
            onClick={() => setId(k)}
            className={cx("shrink-0 border-b-2 px-3 py-2 text-left text-[13px] transition", k === id ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg")}
          >
            {VIZ[k].tab}
          </button>
        ))}
      </div>
      <Viz key={id} id={id} />
      <p className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <span className="max-w-2xl">{v.blurb}</span>
        <Link href={`/modules/${v.moduleId}`} className="flex items-center gap-1 text-accent hover:underline">
          Voir le cours ({v.chapter}) <ArrowRight size={14} />
        </Link>
      </p>
    </>
  );
}
