import { notFound } from "next/navigation";
import { ModuleTabs } from "@/components/ModuleTabs";
import { getModule, modulesOf } from "@/content";

export default async function ModuleLayout({ children, params }: LayoutProps<"/modules/[moduleId]">) {
  const { moduleId } = await params;
  const mod = getModule(moduleId);
  if (!mod) notFound();
  const siblings = modulesOf(mod.language);
  const i = siblings.findIndex((m) => m.id === mod.id);
  const prev = siblings[i - 1];
  const next = siblings[i + 1];
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ModuleTabs
        id={mod.id}
        language={mod.language}
        chapterNumber={mod.chapterNumber}
        title={mod.title}
        firstExerciseId={mod.exercises[0].id}
        prev={prev && { id: prev.id, title: prev.title }}
        next={next && { id: next.id, title: next.title }}
      />
      {children}
    </div>
  );
}
