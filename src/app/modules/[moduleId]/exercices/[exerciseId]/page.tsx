import { notFound } from "next/navigation";
import { Arena } from "@/components/Arena";
import { getExercise, modules } from "@/content";

export function generateStaticParams() {
  return modules.flatMap((m) => m.exercises.map((e) => ({ moduleId: m.id, exerciseId: e.id })));
}

export async function generateMetadata({ params }: PageProps<"/modules/[moduleId]/exercices/[exerciseId]">) {
  const { moduleId, exerciseId } = await params;
  const found = getExercise(moduleId, exerciseId);
  return { title: found ? `${found.exercise.title} · Arène` : "Révis'Code" };
}

export default async function ExercisePage({ params }: PageProps<"/modules/[moduleId]/exercices/[exerciseId]">) {
  const { moduleId, exerciseId } = await params;
  const found = getExercise(moduleId, exerciseId);
  if (!found) notFound();
  const { module } = found;
  const { solutionCode: _, ...exercise } = found.exercise; // eslint-disable-line @typescript-eslint/no-unused-vars
  return (
    <Arena
      moduleId={module.id}
      language={module.language}
      exercise={exercise}
      siblings={module.exercises.map((e) => ({ id: e.id, title: e.title }))}
    />
  );
}
