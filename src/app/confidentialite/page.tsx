import { connection } from "next/server";

export const metadata = { title: "Confidentialité · Révis'Code" };

export default async function Page() {
  await connection(); // coordonnées lues au moment de la visite, pas à la construction
  const contact = process.env.SITE_CONTACT;
  const host = process.env.SITE_HOST;
  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 px-6 py-10 text-[15px] leading-relaxed [&_h2]:mb-1 [&_h2]:text-sm [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
      <h1 className="text-2xl font-semibold tracking-tight">Confidentialité</h1>
      <section>
        <h2>Ce que le site conserve si vous créez un compte</h2>
        <ul>
          <li>votre pseudo, visible par tous dans le classement ;</li>
          <li>votre mot de passe, sous une forme chiffrée qui ne permet pas de le relire ;</li>
          <li>par exercice : le nombre d’essais, la réussite et sa date, les points, et si la solution a été affichée.</li>
        </ul>
        <p className="mt-2">Ces informations servent uniquement au classement. Aucun e-mail ni nom réel n’est demandé. Le code soumis est exécuté pour être corrigé, puis effacé.</p>
      </section>
      <section>
        <h2>Ce qui reste dans votre navigateur</h2>
        <p>Vos brouillons, vos notes, vos quiz et votre calendrier de révision sont enregistrés sur votre appareil. Le code Java et les soumissions sont envoyés au serveur, le temps de les exécuter. Un seul cookie est utilisé, pour rester connecté 30 jours.</p>
      </section>
      <section>
        <h2>Services extérieurs</h2>
        <p>L’éditeur de code et Python sont téléchargés depuis jsDelivr, qui reçoit donc votre adresse IP. Aucune mesure d’audience ni publicité.</p>
      </section>
      <section>
        <h2>Effacer vos données</h2>
        <p>
          « Supprimer mon compte », dans la page Mon compte, efface immédiatement le compte et les points ; une copie peut subsister quelque temps dans les sauvegardes techniques.
          {contact ? ` Pour toute question ou demande d’accès : ${contact}.` : ""} Vous pouvez aussi adresser une réclamation à la CNIL.
        </p>
      </section>
      {host && (
        <section>
          <h2>Hébergement</h2>
          <p>{host}</p>
        </section>
      )}
    </main>
  );
}
