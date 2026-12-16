import { notFound } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { ACCOUNTS } from "@/lib/features";

export const metadata = { title: "Créer un compte · Révis'Code" };

export default function Page() {
  if (!ACCOUNTS) notFound();
  return <AuthForm mode="inscription" />;
}
