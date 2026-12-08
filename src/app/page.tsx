import { Dashboard, type ModuleSummary } from "@/components/Dashboard";
import { modules, PARCOURS } from "@/content";

export default function Home() {
  const summaries: ModuleSummary[] = modules.map((m) => ({
    id: m.id,
    language: m.language,
    chapterNumber: m.chapterNumber,
    title: m.title,
    tagline: m.tagline,
    exercises: m.exercises.map((e) => ({
      id: e.id,
      title: e.title,
      difficulty: e.difficulty,
      paper: e.isPaperModeAvailable,
      tags: e.tags ?? [],
    })),
  }));
  return <Dashboard modules={summaries} parcours={PARCOURS} />;
}
