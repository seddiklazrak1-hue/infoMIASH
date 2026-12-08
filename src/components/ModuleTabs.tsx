"use client";

import { ChevronLeft, ChevronRight, FileText, Swords } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Language } from "@/lib/types";
import { cx, LangBadge } from "./ui";

interface Props {
  id: string;
  language: Language;
  chapterNumber: number;
  title: string;
  firstExerciseId: string;
  prev?: { id: string; title: string };
  next?: { id: string; title: string };
}

export function ModuleTabs({ id, language, chapterNumber, title, firstExerciseId, prev, next }: Props) {
  const path = usePathname();
  const inArena = path.includes("/exercices/");
  const tab = (active: boolean) =>
    cx(
      "flex h-full items-center gap-1.5 border-b-2 px-1 text-[13px] transition",
      active ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg",
    );
  return (
    <div className="flex h-11 shrink-0 items-center gap-5 border-b border-border bg-panel px-4">
      <div className="flex min-w-0 items-center gap-2">
        <LangBadge lang={language} />
        <span className="font-mono text-xs text-muted">Ch. {chapterNumber}</span>
        <span className="truncate text-sm font-medium">{title}</span>
      </div>
      <nav className="flex h-full items-center gap-4">
        <Link href={`/modules/${id}`} className={tab(!inArena)}>
          <FileText size={14} /> Cours &amp; Aide-mémoire
        </Link>
        <Link href={`/modules/${id}/exercices/${firstExerciseId}`} className={tab(inArena)}>
          <Swords size={14} /> Arène d&apos;exercices
        </Link>
      </nav>
      <div className="ml-auto flex items-center gap-1 text-xs text-muted">
        {prev && (
          <Link href={`/modules/${prev.id}`} className="flex items-center gap-1 rounded-md px-2 py-1 hover:bg-elev hover:text-fg" title={prev.title}>
            <ChevronLeft size={14} /> Chapitre préc.
          </Link>
        )}
        {next && (
          <Link href={`/modules/${next.id}`} className="flex items-center gap-1 rounded-md px-2 py-1 hover:bg-elev hover:text-fg" title={next.title}>
            Chapitre suiv. <ChevronRight size={14} />
          </Link>
        )}
      </div>
    </div>
  );
}
