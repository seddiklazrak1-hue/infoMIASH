import { ArrowRight, Brain, FlaskConical, ListChecks, Table2, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/Markdown";
import { QuickQuiz } from "@/components/QuickQuiz";
import { RunnableSnippet } from "@/components/RunnableSnippet";
import { DifficultyBadge } from "@/components/ui";
import { getModule, modules } from "@/content";

export function generateStaticParams() {
  return modules.map((m) => ({ moduleId: m.id }));
}

export async function generateMetadata({ params }: PageProps<"/modules/[moduleId]">) {
  const { moduleId } = await params;
  const mod = getModule(moduleId);
  return { title: mod ? `${mod.title} · Révis'Code` : "Révis'Code" };
}

const SECTIONS = [
  ["cours", "Cours"],
  ["aide-memoire", "Aide-mémoire"],
  ["memoire", "Schéma mémoire & pièges"],
  ["exemple", "Tester cet exemple"],
  ["checkup", "Check-up rapide"],
  ["pratique", "Passer à la pratique"],
] as const;

export default async function LessonPage({ params }: PageProps<"/modules/[moduleId]">) {
  const { moduleId } = await params;
  const mod = getModule(moduleId);
  if (!mod) notFound();
  const { lesson } = mod;

  return (
    <div className="mx-auto flex w-full max-w-6xl gap-10 px-6 py-8">
      <aside className="sticky top-24 hidden h-fit w-48 shrink-0 lg:block">
        <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted">Sur cette page</p>
        <ul className="space-y-1 text-[13px]">
          {SECTIONS.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} className="block rounded px-2 py-1 text-muted hover:bg-elev hover:text-fg">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </aside>

      <article className="min-w-0 max-w-3xl flex-1 space-y-12">
        <header>
          <p className="text-sm text-muted">{mod.tagline}</p>
        </header>

        <section id="cours" className="scroll-mt-28">
          <Markdown moduleId={mod.id}>{lesson.summaryMarkdown}</Markdown>
        </section>

        <section id="aide-memoire" className="scroll-mt-28">
          <SectionTitle icon={<Table2 size={16} />}>Aide-mémoire</SectionTitle>
          {lesson.cheatSheetTable.caption && <p className="mb-2 text-sm text-muted">{lesson.cheatSheetTable.caption}</p>}
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-[13px]">
              <thead className="bg-elev">
                <tr>
                  {lesson.cheatSheetTable.headers.map((h) => (
                    <th key={h} className="border-b border-border px-3 py-2 text-left font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lesson.cheatSheetTable.rows.map((row, i) => (
                  <tr key={i} className="border-b border-border last:border-0">
                    {row.map((cell, j) => (
                      <td key={j} className={j === 0 ? "px-3 py-2 align-top font-mono text-[12.5px] text-accent" : "px-3 py-2 align-top"}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="memoire" className="scroll-mt-28">
          <SectionTitle icon={<TriangleAlert size={16} />}>Schéma mémoire &amp; pièges classiques</SectionTitle>
          <div className="rounded-lg border border-warn/30 bg-warn/5 p-4">
            <Markdown moduleId={mod.id}>{lesson.memoryNote}</Markdown>
          </div>
        </section>

        <section id="exemple" className="scroll-mt-28">
          <SectionTitle icon={<FlaskConical size={16} />}>Tester cet exemple</SectionTitle>
          <RunnableSnippet language={mod.language} code={lesson.interactiveExampleCode} title={`Exemple ${mod.language === "python" ? "Python" : "Java"} — modifiable`} />
        </section>

        <section id="checkup" className="scroll-mt-28">
          <SectionTitle icon={<Brain size={16} />}>Check-up rapide ({lesson.quickQuiz.length} questions)</SectionTitle>
          <QuickQuiz moduleId={mod.id} questions={lesson.quickQuiz} />
        </section>

        <section id="pratique" className="scroll-mt-28">
          <SectionTitle icon={<ListChecks size={16} />}>Passer à la pratique</SectionTitle>
          <ul className="divide-y divide-border rounded-lg border border-border bg-panel">
            {mod.exercises.map((e, i) => (
              <li key={e.id}>
                <Link href={`/modules/${mod.id}/exercices/${e.id}`} className="group flex items-center gap-3 px-4 py-3 hover:bg-elev/50">
                  <span className="font-mono text-xs text-muted">{i + 1}</span>
                  <span className="flex-1 text-sm">{e.title}</span>
                  {e.isPaperModeAvailable && <span className="text-[11px] text-muted">✎ papier</span>}
                  <DifficultyBadge d={e.difficulty} />
                  <ArrowRight size={14} className="text-muted transition group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </article>
    </div>
  );
}

function SectionTitle({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold tracking-tight">
      <span className="text-accent">{icon}</span>
      {children}
    </h2>
  );
}
