# Mettre Révis'Code en ligne

Trois conteneurs : **caddy** (HTTPS automatique), **web** (le site et la base SQLite) et **runner** (exécute le code des élèves, sans réseau). Un hébergement « statique » ou Vercel ne convient pas : il faut un serveur capable de lancer Java et Docker.

## 1. Ce qu'il vous faut

- Un serveur Linux (VPS), Debian ou Ubuntu : **2 cœurs et 4 Go de mémoire** conseillés.
- Un nom de domaine, avec un enregistrement `A` pointant vers l'adresse IP du serveur.
- Les ports 80 et 443 ouverts, et Docker installé : <https://docs.docker.com/engine/install/>.
- Le code dans un dépôt Git **privé** : il contient toutes les solutions.

Les exercices s'inspirent des TD de vos enseignants : demandez leur accord avant d'ouvrir le site au public.

## 2. Installer

Sur le serveur, dans le dossier du projet :

```bash
cp .env.example .env
```

Renseignez `DOMAIN`, `SITE_CONTACT` (une adresse pour les demandes sur les données) et `SITE_HOST` (nom et adresse de l'hébergeur), puis :

```bash
docker compose up -d --build
```

## 3. Vérifier l'isolation (obligatoire)

```bash
docker compose exec runner node runner/check.ts
```

Chaque ligne doit commencer par ✓. Sinon, arrêtez le site (`docker compose down`) et corrigez avant d'inviter qui que ce soit.

Ouvrez ensuite `https://votre-domaine`, créez un compte et réussissez un exercice Python et un exercice Java.

## 4. Au quotidien

Voir les comptes, donner un nouveau mot de passe, supprimer un compte :

```bash
docker compose exec web node scripts/admin.ts liste
```

```bash
docker compose exec web node scripts/admin.ts mot-de-passe PSEUDO
```

```bash
docker compose exec web node scripts/admin.ts supprimer PSEUDO
```

Mettre à jour le site :

```bash
git pull && docker compose up -d --build
```

La base est sauvegardée chaque jour dans `/data/sauvegardes` (14 jours gardés), mais **sur le même serveur**. Copiez-la régulièrement ailleurs :

```bash
docker compose cp web:/data/sauvegardes ./sauvegardes
```

Ne lancez jamais `docker compose down -v` : l'option `-v` efface la base.

Pensez aussi aux mises à jour de sécurité : celles du serveur, et `docker compose build --pull` une fois par mois.

## Limites connues

- Les tests sont lisibles dans le navigateur et n'importe qui peut afficher une solution sans être connecté, puis la recopier. Le serveur empêche de s'inventer des points, pas de recopier une réponse : le classement est un jeu, pas une note.
- La progression (statuts, notes, brouillons) reste dans le navigateur ; seuls les points suivent le compte.
- Sans e-mail, un mot de passe oublié se réinitialise à la main (commande ci-dessus).
