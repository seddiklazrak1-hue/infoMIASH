import { notFound } from "next/navigation";
import { AccountPage } from "@/components/AccountPage";
import { allExercises } from "@/content";
import { ACCOUNTS } from "@/lib/features";

export const metadata = { title: "Mon compte · Révis'Code" };

export default function Page() {
  if (!ACCOUNTS) notFound();
  return <AccountPage titles={Object.fromEntries(allExercises().map(({ module, exercise }) => [`${module.id}/${exercise.id}`, exercise.title]))} />;
}
