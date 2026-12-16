# Révis'Code

Plateforme de révision **Python** (structures de données & algorithmique, L2 MIASHS S3) et **Java POO** (niveau 1), dont les exercices reprennent ceux des TD : mêmes noms de fonctions et de classes, mêmes données, questions de prédiction façon partiel.

- **Cours** façon W3Schools : synthèse, aide-mémoire, schéma mémoire & pièges, exemple exécutable, check-up de 3 questions.
- **Arène** façon LeetCode : énoncé / éditeur Monaco, « Exécuter les exemples » (tests visibles) et « Soumettre » (tests cachés compris), console entrée / attendu / obtenu, indices progressifs, solution.
- **Mode Papier** global : pas d'exécution, de coloration ni de complétion ; exercices de traçage mémoire et de débogage statique, correction pas à pas.
- **Répétition espacée** (Leitner 1 → 2 → 4 → 8 → 16 → 32 jours), statuts Non vu / À revoir / Maîtrisé, notes personnelles, export/import JSON.
- **Cmd/Ctrl + K** : aide-mémoire (dict.get, slicing, StringBuilder, ArrayList, HashMap, Math…). Thème sombre/clair.

## Lancer

```bash
npm install
npm run dev        # http://127.0.0.1:3200
```

Prérequis pour Java : un JDK 11+ (`javac` et `java` dans le PATH). Python tourne entièrement dans le navigateur (Pyodide, chargé depuis le CDN jsDelivr à la première exécution, ~10 s).

## Contenu

| Parcours | Modules | Source |
|---|---|---|
| Python | 5 chapitres, 27 exercices | TD2 → TD6 (mutabilité, set/dict, matrices creuses, récursivité & DP, fichiers/graphes) |
| Java | 6 chapitres, 26 exercices | TD 1 → TD 8 + défis type annales (crible, NombreComplexe, parseur de relevés) |

Chaque module suit le schéma de `src/lib/types.ts` (`Module` → `lesson` + `exercises[]`, chaque exercice avec `testCases` visibles/cachés et éventuellement `paperTasks`). Le contenu est dans `src/content/python/*.ts` et `src/content/java/*.ts`, déclaré dans `src/content/index.ts`.

Format des tests :
- **Python** : `input` est une expression évaluée après le code de l'élève ; `expectedOutput` une expression Python (ou `raises NomErreur`).
- **Java** : `input` est une expression (`Classe.methode(...)`) ou un bloc d'instructions terminé par `return …;` ; `expectedOutput` est l'affichage attendu (ou `throws NomException`). Les appels statiques sont toujours qualifiés par le nom de la classe.

## Vérifier le contenu

```bash
npm run verify:content            # tout
npm run verify:content -- java    # filtre sur l'id du module
```

Pour chaque module : index des quiz valides, exemples du cours exécutables, ≥ 1 test visible et ≥ 1 caché par exercice, **la solution passe 100 % des tests** et **le squelette de départ ne les passe pas**.

## Architecture

- `public/py/worker.js` + `public/py/harness.py` : Web Worker *module* Pyodide ; comptage des appels et des lignes exécutées (`sys.settrace`), garde-fou boucle infinie, délai de 15 s (le worker est tué puis recréé).
- `src/lib/java/` : génération d'un `__Runner.java` (une méthode par test, formatage stable des tableaux, collections, maps, doubles), compilation et exécution ; route `POST /api/java`.
- `src/lib/progress.ts` : progression dans `localStorage` (`reviscode:progress:v1`).

### Moteur Java et sécurité

`JAVA_RUNNER` choisit le moteur :

| Valeur | Comportement |
|---|---|
| `local` (défaut en développement) | `javac`/`java` sur la machine, dossier temporaire, délais (compilation 20 s, exécution 10 s), `-Xmx256m`. **Pas de bac à sable** : c'est pourquoi le serveur n'écoute que sur 127.0.0.1. |
| `piston` | API [Piston](https://github.com/engineer-man/piston) isolée : `PISTON_URL`, `PISTON_TOKEN`, `PISTON_JAVA_VERSION`. À utiliser pour tout déploiement. |
| non défini en production | exécution Java désactivée. |

Ne déployez jamais l'app publiquement avec `JAVA_RUNNER=local`.

## Labo 3D

Six animations manipulables (`/labo-3d`, et dans les cours concernés) : références et mutabilité, double boucle sur une matrice, triple boucle sur un cube, tris, arbre d'appels de Fibonacci, parcours de graphe.

- `src/lib/viz/traces.ts` : exécution précalculée, étape par étape (ligne de code, variables, explication). Sans dépendance 3D.
- `src/lib/viz/registry.ts` : catalogue des animations.
- `src/components/viz/engine.tsx` : ressorts, caméra, textes, canvas (rendu à la demande : rien n'est recalculé quand rien ne bouge).
- `src/components/viz/Shell.tsx` : lecteur, code synchronisé, variables, plein écran.
- `src/components/viz/scenes/` : une scène par fichier.

Pour en ajouter une : une trace, une scène, une entrée dans `registry.ts` et `Viz.tsx`, puis un bloc ` ```viz ` contenant son identifiant dans la leçon. `npm run verify:content` refuse un identifiant inconnu.

### Rejouer l'exécution réelle (arène et mini-éditeurs)

« Voir mon erreur en 3D » rejoue le code de l'élève sur le test raté. Rien n'est à écrire par exercice :

1. **Enregistrement**, ligne par ligne, de la mémoire : `run_trace` dans `public/py/harness.py` (`sys.settrace`) et `src/lib/java/tracer.ts` (JDI, le débogueur du JDK). Même format : `TraceOutput` dans `src/lib/types.ts`. En Java, exécution locale uniquement (`JAVA_RUNNER=local`).
2. **Analyse** dans `src/lib/viz/memory.ts` : explication de chaque étape, comparaison obtenu / attendu, ligne qui a écrit la mauvaise valeur, indice hors limites, boucle ou récursion infinie.
3. **Scène** : `src/components/viz/MemoryScene.tsx`.

Au-delà de 600 étapes, seuls le début et la fin sont gardés. Après une modification du harnais ou des exemples : `npm run build:traces`.

## Comptes, points et classement

Barème (`src/lib/points.ts`) : 5 points au premier essai, 3 au deuxième, 1 ensuite ; une seule fois par exercice, et 0 si la solution a été affichée avant. **Le serveur revérifie chaque réussite** (`/api/soumissions`) et lui seul attribue les points. Sans compte, tout reste utilisable en Python, sans points.

- Base (`src/lib/server/db.ts`) : SQLite, dans `data/reviscode.db` en local, sur Turso en ligne.
- Comptes : pseudo et mot de passe (scrypt), session par cookie. Gestion : `npm run admin -- liste`.
- Exécution du code (`src/lib/server/execute.ts`) : sur votre machine en local ; en ligne, dans une machine jetable sans réseau (Vercel Sandbox), préparée et contrôlée par `scripts/prepare-sandbox.ts` à chaque déploiement.

Mise en ligne : [MISE-EN-LIGNE.md](MISE-EN-LIGNE.md) (Vercel). Pour un serveur à soi, avec Docker : [DEPLOIEMENT.md](DEPLOIEMENT.md).
