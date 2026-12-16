# Mettre Révis'Code en ligne sur Vercel

Le site est relié au dépôt GitHub : chaque envoi sur `main` le met à jour. Sans base de données, il se construit sans comptes, sans classement et sans Java. Pour les activer :

## 1. Garder un seul projet

Trois projets Vercel sont reliés au dépôt. Gardez celui de `info-miash.vercel.app` et déconnectez ou supprimez les deux autres (**Settings → Git** ou **Settings → General**).

Rendez aussi le dépôt GitHub **privé** : il contient toutes les solutions.

## 2. Créer la base de données

Dans le projet Vercel : **Storage → Create Database → Turso**.

- Offre : gratuite.
- Région : **Irlande (Dublin)** si elle est proposée, sinon une autre région d'Europe. Le site tourne à Dublin (`vercel.json`).
- Reliez-la au projet, pour la production.

Vérifiez dans **Settings → Environment Variables** que `TURSO_DATABASE_URL` et `TURSO_AUTH_TOKEN` existent, avec exactement ces noms. Vous pouvez y ajouter `SITE_CONTACT` (adresse affichée sur la page Confidentialité) et `SITE_HOST` (nom et adresse de l'hébergeur).

## 3. Redéployer

**Deployments → … → Redeploy**. Le premier déploiement prend quelques minutes de plus : il prépare la machine isolée qui exécutera le code des élèves.

Dans le journal de construction, vous devez lire « Isolation correcte. », puis « image créée ». Si le contrôle échoue, le déploiement s'arrête et l'ancienne version du site reste en ligne.

Essayez ensuite : créez un compte, réussissez un exercice Python puis un exercice Java, et regardez le classement.

## Limites de l'offre gratuite

Vercel Sandbox (offre Hobby, relevé en décembre 2026) : 5 000 exécutions et 5 heures de calcul par mois, 10 machines à la fois, 20 à 40 démarrages par minute. Au-delà, rien n'est facturé : Java et la validation des points s'arrêtent jusqu'au mois suivant.

Une exécution est consommée par chaque lancement de Java et par chaque réussite en Python à valider. Les essais Python ratés et les exemples tournent dans le navigateur, sans rien consommer. Chaque compte est limité à 100 exécutions par jour.

L'offre Hobby est réservée à un usage personnel et non commercial.

## Gérer les comptes

Créez un fichier `.env.admin` (jamais envoyé sur GitHub) contenant `TURSO_DATABASE_URL` et `TURSO_AUTH_TOKEN`, puis :

```bash
npm run admin -- liste
```

```bash
npm run admin -- mot-de-passe PSEUDO
```

```bash
npm run admin -- supprimer PSEUDO
```

```bash
npm run admin -- sauvegarde
```

La dernière commande enregistre une copie des comptes et des points dans `data/sauvegardes`.

## À savoir

- Le classement est un jeu, pas une note : on peut afficher une solution sans être connecté, puis la recopier. Le serveur empêche seulement de s'inventer des points.
- La progression (statuts, notes, brouillons) reste dans le navigateur ; seuls les points suivent le compte.
- Les exercices s'inspirent des TD de vos enseignants : demandez leur accord avant de diffuser le site.
