import type { Module } from "../../lib/types.ts";
import { H, md, T } from "../md.ts";

const mod: Module = {
  id: "py-recursivite",
  language: "python",
  chapterNumber: 4,
  title: "Complexité, récursivité & programmation dynamique",
  tagline: "TD5 & TD2 Ex. 4 : déboguer un tri, tri par sélection, tri fusion, Fibonacci en 4 versions, sac à dos.",
  lesson: {
    summaryMarkdown: md`
Ce chapitre réunit le TD5 (déboguer, mesurer, Fibonacci, sac à dos) et les tris du TD2. Chaque algorithme de l'arène est expliqué ici pas à pas :
tri à bulles (à déboguer), tri par sélection, Fibonacci en quatre versions, tri fusion, sac à dos.

## 1. Évaluer la correction de son code (TD5)

Trois réflexes :

1. **Mon code s'exécute-t-il sans erreur ?** Lire le message : *fichier, ligne, fonction, type d'erreur*.
   \`IndexError: list index out of range\` à la ligne de \`l[i+1]\` ⇒ \`i+1\` dépasse \`len(l) - 1\`.
2. **Se comporte-t-il comme attendu sur plusieurs cas ?** Un seul exemple qui « marche » ne prouve rien.
3. **Localiser et corriger** : \`print(i, i+1)\` avant la ligne fautive, \`print(l)\` à chaque passage, puis des \`assert\`.

Jeu de tests minimal d'un tri : liste **vide**, **un seul élément**, **déjà triée**, **inversée**, **avec doublons**, **longue liste aléatoire**.

\`\`\`python-run
def tri(l):
    return sorted(l)            # remplacez par votre tri pour le tester

assert tri([]) == []
assert tri([7]) == [7]
assert tri([1, 2, 3]) == [1, 2, 3]
assert tri([3, 2, 1]) == [1, 2, 3]
assert tri([2, 1, 2]) == [1, 2, 2]
print("tous les tests passent")
\`\`\`

\`assert condition\` ne fait rien si la condition est vraie, et lève \`AssertionError\` sinon : c'est un test automatique.

## 2. Le tri à bulles (le \`tri.py\` du TD5)

On parcourt la liste en comparant chaque case à sa **voisine de droite** et on les échange si elles sont dans le désordre.
Après le 1er passage, le plus grand élément est « remonté » tout au bout ; après le 2e, le deuxième plus grand est à sa place, etc.

\`\`\`
[5, 1, 4, 2]   passage 0 : 5↔1 → [1,5,4,2], 5↔4 → [1,4,5,2], 5↔2 → [1,4,2,5]   (5 est placé)
               passage 1 : 1<4 ok, 4↔2 → [1,2,4,5]                          (4 est placé)
               passage 2 : aucun échange → la liste est triée, on peut s'arrêter
\`\`\`

- Les indices comparés vont jusqu'à \`i + 1 <= n - 1\`, donc \`i\` parcourt \`range(n - 1)\` (et non \`range(n)\` : c'est le bug classique).
- Au passage \`p\`, les \`p\` dernières cases sont déjà placées : \`range(n - 1 - p)\` suffit.
- Un drapeau \`echange = False\` remis à zéro à chaque passage permet de **s'arrêter** (\`break\`) dès qu'un passage ne change rien.

> **À pratiquer →** [Déboguer puis corriger un tri](exo:deboguer-tri)

## 3. Le tri par sélection (TD2)

Pour chaque position \`i\` : chercher l'**indice du minimum** dans la partie non triée \`l[i:]\`, puis l'**échanger** avec \`l[i]\`.

\`\`\`python-run
def tri_par_selection(l):
    n = len(l)
    for i in range(n - 1):
        indice_min = i
        for j in range(i + 1, n):          # chercher le minimum de l[i:]
            if l[j] < l[indice_min]:
                indice_min = j
        l[i], l[indice_min] = l[indice_min], l[i]
        print(f"i = {i} : {l}")
    return l

tri_par_selection([29, 10, 14, 37, 13])
\`\`\`

Nombre de comparaisons : $(n-1) + (n-2) + \dots + 1 = \frac{n(n-1)}{2}$, **quelle que soit** la liste (même déjà triée) : $O(n^2)$.
La fonction **mute** la liste reçue (tri en place) et la renvoie aussi.

**À manipuler** : étirez les barres, lancez le tri, puis passez de « Sélection » à « Bulles » sur la même liste pour comparer les compteurs.

\`\`\`viz
tri
\`\`\`

> **À pratiquer →** [Tri par sélection](exo:tri-selection)

## 4. Complexité

On compte les **opérations élémentaires** en fonction de la taille $n$ de l'entrée, dans le **pire cas**, à une constante près.

| Notation | Nom | Exemple de ce chapitre |
|---|---|---|
| $O(1)$ | constante | accès \`l[i]\`, \`d[k]\`, une étape de \`fibo_opti\` |
| $O(\log n)$ | logarithmique | nombre de niveaux de découpage du tri fusion |
| $O(n)$ | linéaire | \`fibo_memo\`, \`fibo_liste\`, \`fibo_opti\`, fusion de deux listes |
| $O(n \log n)$ | quasi-linéaire | tri fusion, \`sorted\` |
| $O(n^2)$ | quadratique | tri à bulles, tri par sélection |
| $O(2^n)$ | exponentielle | Fibonacci récursif naïf |

## 5. Récursivité et pile d'appels

Une fonction récursive a **un cas de base** (arrêt) et **un appel sur un problème plus petit**.
Chaque appel empile un *cadre* sur la **pile d'appels** ; Python limite sa profondeur (~1000) → \`RecursionError\`.

**Compter les appels avec une variable globale.** Une variable définie hors de toute fonction est *globale* ; pour la **modifier** dans une fonction,
il faut la déclarer \`global appels\`, sinon \`appels += 1\` crée une variable locale (et lève \`UnboundLocalError\`).

\`\`\`python-run
appels = 0
def fibo(n):
    global appels
    appels += 1
    if n <= 1:                 # cas de base
        return n
    return fibo(n - 1) + fibo(n - 2)

print(" n | Nb appels")
for n in range(1, 9):
    appels = 0                 # remise à zéro avant chaque mesure
    fibo(n)
    print(f"{n:>2} | {appels:>9}")
\`\`\`

Le nombre d'appels croît **exponentiellement** : on recalcule sans cesse les mêmes valeurs (voir l'arbre dans « Schéma mémoire »).

## 6. Fibonacci : quatre versions (TD5)

\`\`\`python-run
memo = {0: 0, 1: 1}                      # résultats déjà connus
def fibo_memo(n):
    if n not in memo:                    # calculé une seule fois
        memo[n] = fibo_memo(n - 1) + fibo_memo(n - 2)
    return memo[n]

def fibo_liste(n):                       # toutes les valeurs F0..Fn
    valeurs = [0, 1]
    for i in range(2, n + 1):
        valeurs.append(valeurs[i - 1] + valeurs[i - 2])
    return valeurs[: n + 1]              # [: n + 1] gère n = 0 → [0]

def fibo_opti(n):                        # seulement les deux dernières
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b                  # affectation simultanée
    return a

print(fibo_memo(30), fibo_liste(7), fibo_opti(30))
\`\`\`

- **Mémoïsation** : stocker chaque $F_k$ dans un dictionnaire → $O(n)$ appels, mais la récursion reste profonde (\`RecursionError\` vers $n = 1000$).
- **Liste** : du plus petit au plus grand, $O(n)$ en temps **et** en mémoire.
- **Optimisée** : \`a, b = b, a + b\` calcule le membre droit **avant** d'affecter ; $O(1)$ en mémoire : la meilleure pour $F_{1000}$.

**À manipuler** : lancez la version naïve, cliquez sur un appel pour voir ses doublons, puis activez le mémo.

\`\`\`viz
fibo
\`\`\`

> **À pratiquer →** [Fibonacci en 4 versions](exo:fibonacci-4-versions)

## 7. Diviser pour régner : le tri fusion

1. **Diviser** la liste en deux moitiés (\`l[:milieu]\`, \`l[milieu:]\`) ;
2. **trier** récursivement chaque moitié (cas de base : une liste de 0 ou 1 élément est triée) ;
3. **fusionner** deux listes triées en une seule, en $O(n)$.

**La fusion** avance deux indices \`i\` et \`j\` : à chaque tour on prend le plus petit des deux éléments de tête. Quand une liste est épuisée,
on recopie **le reste** de l'autre d'un coup.

\`\`\`python-run
def fusion(g, d):
    res = []
    i = j = 0
    while i < len(g) and j < len(d):
        if g[i] <= d[j]:              # <= : à égalité on prend à gauche (tri stable)
            res.append(g[i])
            i += 1
        else:
            res.append(d[j])
            j += 1
    res.extend(g[i:])                 # un des deux restes est vide
    res.extend(d[j:])
    return res

print(fusion([1, 4, 9], [2, 3, 10, 12]))
\`\`\`

Profondeur $\log_2 n$, chaque niveau fusionne $n$ éléments au total ⇒ $O(n \log n)$. Contrairement aux deux tris précédents,
le tri fusion **renvoie une nouvelle liste** et ne modifie pas l'entrée.

> **À pratiquer →** [Tri fusion](exo:tri-fusion)

## 8. Programmation dynamique : le sac à dos (TD5)

On a \`n\` objets (poids \`poids[i]\`, valeur \`valeurs[i]\`) et un sac de capacité \`W\`. Quelle valeur maximale peut-on emporter ?

**Idée** : remplir un tableau de sous-problèmes, du plus petit au plus grand.
\`T[i][w]\` = meilleure valeur avec **les \`i\` premiers objets** et une capacité \`w\`. Le tableau a \`n + 1\` lignes et \`W + 1\` colonnes ; la ligne 0 vaut 0.

Pour l'objet numéro \`i\` (d'indice \`i - 1\` dans les listes, d'où le décalage) :
- **sans** lui : \`T[i - 1][w]\` ;
- **avec** lui, s'il rentre (\`poids[i - 1] <= w\`) : \`T[i - 1][w - poids[i - 1]] + valeurs[i - 1]\` ;
- \`T[i][w]\` = le meilleur des deux.

\`\`\`python-run
poids, valeurs, W = [2, 3, 4], [3, 4, 5], 5
n = len(poids)
T = [[0] * (W + 1) for _ in range(n + 1)]
for i in range(1, n + 1):
    for w in range(W + 1):
        T[i][w] = T[i - 1][w]
        if poids[i - 1] <= w:
            T[i][w] = max(T[i][w], T[i - 1][w - poids[i - 1]] + valeurs[i - 1])
for ligne in T:
    print(ligne)
print("valeur max :", T[n][W])
\`\`\`

**Retrouver les objets choisis** : on remonte de \`T[n][W]\`. Si \`T[i][w] != T[i - 1][w]\`, l'objet \`i\` a été pris :
on le note et on retire son poids (\`w -= poids[i - 1]\`). Ici on retrouve les objets 1 et 2 (poids 2 + 3, valeur 3 + 4 = 7).
Coût : $O(n \times W)$ au lieu de $O(2^n)$ pour tester tous les sous-ensembles.

> **À pratiquer →** [Programmation dynamique : le sac à dos](exo:sac-a-dos)
`,
    cheatSheetTable: {
      caption: "Les algorithmes du chapitre",
      headers: ["Algorithme", "Temps", "Mémoire", "À retenir"],
      rows: [
        ["Tri à bulles", "O(n²)", "O(1)", "voisins échangés ; range(n - 1 - p) ; arrêt si aucun échange"],
        ["Tri par sélection", "O(n²), n(n-1)/2 comparaisons", "O(1)", "indice du min de l[i:], puis échange"],
        ["Tri fusion", "O(n log n)", "O(n)", "renvoie une nouvelle liste ; fusion avec deux indices"],
        ["Fibonacci naïf", "O(2ⁿ)", "O(n) (pile)", "inutilisable dès n ≈ 40"],
        ["Fibonacci mémoïsé", "O(n)", "O(n) memo + pile", "if n not in memo ; RecursionError vers 1000"],
        ["Fibonacci liste", "O(n)", "O(n)", "valeurs[: n + 1]"],
        ["Fibonacci optimisé", "O(n)", "O(1)", "a, b = b, a + b — le meilleur choix"],
        ["Sac à dos (DP)", "O(n × W)", "O(n × W)", "T[i][w] = max(sans, avec) ; remontée pour les objets"],
        ["global x", "—", "—", "pour modifier une variable globale dans une fonction"],
        ["assert cond", "—", "—", "AssertionError si cond est fausse"],
      ],
    },
    memoryNote: md`
**Arbre d'appels de \`fibo(4)\` (version naïve) — 9 appels :**

\`\`\`
                    fibo(4)
               /              \
          fibo(3)            fibo(2)
         /       \           /     \
     fibo(2)   fibo(1)   fibo(1)  fibo(0)
     /     \
 fibo(1) fibo(0)
\`\`\`

\`fibo(2)\` est calculé **2 fois**, \`fibo(1)\` **3 fois** : c'est cette redondance que la mémoïsation supprime.
Récurrence du nombre d'appels : $A(n) = 1 + A(n-1) + A(n-2)$ avec $A(0) = A(1) = 1$ → 1, 3, 5, 9, 15, 25, 41, 67…

**Pile d'appels** : au plus profond de \`fibo(4)\`, la pile contient \`fibo(4) → fibo(3) → fibo(2) → fibo(1)\` : profondeur $n$.

**Pièges :**
- Oublier le cas de base → \`RecursionError\`.
- \`appels += 1\` sans \`global appels\` → \`UnboundLocalError\`.
- Un \`memo\` **global** garde ses valeurs d'un appel à l'autre (voulu, mais à savoir pour compter les appels).
- \`range(len(l))\` puis \`l[i+1]\` → \`IndexError\` au dernier tour : utiliser \`range(len(l) - 1)\`.
- Fusion : oublier de recopier le **reste** de la liste non épuisée.
- Sac à dos : l'objet numéro \`i\` est à l'indice \`i - 1\` dans \`poids\` et \`valeurs\`.
`,
    interactiveExampleCode: md`
memo = {0: 0, 1: 1}
appels = 0

def fibo_memo(n):
    global appels
    appels += 1
    if n not in memo:
        memo[n] = fibo_memo(n - 1) + fibo_memo(n - 2)
    return memo[n]

for n in [5, 10, 30]:
    appels = 0
    memo = {0: 0, 1: 1}
    print(f"fibo_memo({n}) = {fibo_memo(n)} en {appels} appels")
`,
    quickQuiz: [
      {
        question: md`Combien de comparaisons le tri par sélection fait-il sur une liste de taille $n$ **déjà triée** ?`,
        options: ["n − 1", "n log n", "n(n − 1)/2", "0"],
        correctIndex: 2,
        explanation: md`La boucle intérieure parcourt toujours toute la partie non triée : $(n-1) + (n-2) + \dots + 1 = \frac{n(n-1)}{2}$, même si aucun échange n'a lieu. $\Theta(n^2)$.`,
      },
      {
        question: md`Ce code lève \`IndexError\`. Pourquoi ?
\`\`\`python
for i in range(len(l)):
    if l[i] > l[i+1]:
        ...
\`\`\``,
        options: ["l est vide", "au dernier tour, i+1 == len(l)", "i commence à 1", "> est interdit sur des listes"],
        correctIndex: 1,
        explanation: md`Les indices valides vont de 0 à \`len(l) - 1\`. Quand \`i = len(l) - 1\`, \`l[i+1]\` n'existe pas : il faut \`range(len(l) - 1)\`.`,
      },
      {
        question: md`Quelle version choisir pour calculer $F_{1000}$ ?`,
        options: ["Récursive naïve", "Récursive mémoïsée", "Itérative ne gardant que deux valeurs", "Toutes se valent"],
        correctIndex: 2,
        explanation: md`La naïve est exponentielle ; la mémoïsée atteint la limite de récursion (~1000 appels imbriqués). L'itérative optimisée est en $O(n)$ temps et $O(1)$ mémoire.`,
      },
    ],
  },
  exercises: [
    {
      id: "deboguer-tri",
      title: "Déboguer puis corriger un tri (tri.py)",
      difficulty: "Moyen",
      isPaperModeAvailable: true,
      tags: ["débogage", "tri", "tests", "TD5"],
      descriptionMarkdown: md`
TD5, exercice 1. Le fichier \`tri.py\` contient une fonction \`tri(l)\` censée trier une liste d'entiers par ordre **croissant**.
Elle est dans l'éditeur… et elle est **boguée**.

1. Exécutez les exemples : quel est le message d'erreur exact, et que nous apprend-il ?
2. Corrigez les bornes du \`range\`. Le résultat est-il trié pour \`[12, 3, 54, 3, 4, 43, 1]\` ? Ajoutez un \`print(l)\` à chaque passage pour suivre l'évolution.
3. Corrigez pour obtenir un **tri correct** (on garde le principe des échanges de voisins : tri à bulles).

Spécification : entiers uniquement, ordre croissant, la liste est triée **en place** et renvoyée ; la liste vide est renvoyée telle quelle.
`,
      constraints: ["Ne pas utiliser `sort` ni `sorted`.", "$O(n^2)$ accepté."],
      hints: [
        "La dernière valeur de `i` affichée avant l'erreur est `len(l) - 1`.",
        "Un seul passage ne fait « remonter » que le plus grand élément en fin de liste.",
        "Répéter les passages : une boucle extérieure de `n - 1` tours (ou jusqu'à ce qu'aucun échange n'ait lieu).",
      ],
      starterCode: md`
def tri(l):
    for i in range(len(l)):
        if l[i] > l[i+1]:
            l[i], l[i+1] = l[i+1], l[i]
    return l
`,
      solutionCode: md`
def tri(l):
    n = len(l)
    for passage in range(n - 1):
        echange = False
        for i in range(n - 1 - passage):
            if l[i] > l[i+1]:
                l[i], l[i+1] = l[i+1], l[i]
                echange = True
        if not echange:
            break
    return l
`,
      testCases: [
        T("tri([3, 1, 2])", "[1, 2, 3]"),
        T("tri([12, 3, 54, 3, 4, 43, 1])", "[1, 3, 3, 4, 12, 43, 54]"),
        H("tri([])", "[]"),
        H("tri([7])", "[7]"),
        H("tri([1, 2, 3, 4])", "[1, 2, 3, 4]", "déjà triée"),
        H("tri([5, 4, 3, 2, 1])", "[1, 2, 3, 4, 5]", "inversée"),
        H("tri([2, 2, 1, 1])", "[1, 1, 2, 2]", "doublons"),
        H("tri(list(range(60, 0, -1)))", "list(range(1, 61))", "longue liste inversée"),
        H("(lambda l: (tri(l), l)[1])([2, 1])", "[1, 2]", "tri en place"),
      ],
      paperTasks: [
        {
          kind: "debug",
          prompt: md`Lecture du message d'erreur (question 1). On exécute \`tri([3, 1, 2])\` avec la version boguée.`,
          code: md`
def tri(l):
    for i in range(len(l)):
        if l[i] > l[i+1]:
            l[i], l[i+1] = l[i+1], l[i]
    return l
`,
          questions: [
            { question: "Type d'erreur levée ?", answer: "IndexError" },
            { question: "Numéro de la ligne fautive ?", answer: "3" },
            { question: "Valeur de `i` au moment de l'erreur ?", answer: "2" },
            { question: "Après correction des bornes seulement, que renvoie `tri([3, 2, 1])` ?", answer: "[2, 1, 3]" },
          ],
          steps: [
            { explanation: "i = 0 : 3 > 1 → échange.", memory: "l = [1, 3, 2]" },
            { explanation: "i = 1 : 3 > 2 → échange.", memory: "l = [1, 2, 3]" },
            { explanation: "i = 2 : on lit `l[3]`, or les indices vont de 0 à 2 → `IndexError: list index out of range` à la ligne 3. Il faut `range(len(l) - 1)`." },
            { explanation: "Avec `range(len(l) - 1)` sur `[3, 2, 1]` : i = 0 → `[2, 3, 1]`, i = 1 → `[2, 1, 3]`. Un seul passage ne suffit pas : le résultat `[2, 1, 3]` n'est pas trié. Il faut répéter les passages.", memory: "[3, 2, 1] → [2, 3, 1] → [2, 1, 3]   (fin d'un passage)" },
          ],
        },
      ],
    },
    {
      id: "tri-selection",
      title: "Tri par sélection",
      difficulty: "Facile",
      isPaperModeAvailable: true,
      tags: ["tri", "O(n²)", "TD2"],
      descriptionMarkdown: md`
TD2, exercice 4. Pour chaque position \`i\` de la liste :

1. on suppose que le plus petit élément restant est en position \`i\` ;
2. on parcourt les positions \`j > i\` pour chercher plus petit ;
3. on mémorise la position du minimum ;
4. à la fin du parcours, on **échange** cet élément avec celui en position \`i\`.

Écrire \`tri_par_selection(l)\` qui trie \`l\` **en place** avec cet algorithme et la renvoie.
`,
      constraints: ["Au plus un échange par passage de la boucle extérieure.", "Ne pas utiliser `min()` sur une tranche, ni `sort`."],
      hints: ["Boucle extérieure : `for i in range(n - 1)`.", "`indice_min = i` puis boucle `for j in range(i + 1, n)`."],
      starterCode: md`
def tri_par_selection(l):
    pass
`,
      solutionCode: md`
def tri_par_selection(l):
    n = len(l)
    for i in range(n - 1):
        indice_min = i
        for j in range(i + 1, n):
            if l[j] < l[indice_min]:
                indice_min = j
        if indice_min != i:
            l[i], l[indice_min] = l[indice_min], l[i]
    return l
`,
      testCases: [
        T("tri_par_selection([5, 2, 4, 1])", "[1, 2, 4, 5]"),
        T("tri_par_selection([3, 1, 4, 1])", "[1, 1, 3, 4]"),
        H("tri_par_selection([])", "[]"),
        H("tri_par_selection([2])", "[2]"),
        H("tri_par_selection([-1, -5, 0, 10, -5])", "[-5, -5, -1, 0, 10]"),
        H("(lambda l: (tri_par_selection(l), l)[1])([2, 1])", "[1, 2]", "tri en place"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`Exécutez l'algorithme **sur papier** avec \`[5, 2, 4, 1]\` et donnez l'état de la liste après chaque passage.`,
          code: md`
def tri_par_selection(l):
    n = len(l)
    for i in range(n - 1):
        indice_min = i
        for j in range(i + 1, n):
            if l[j] < l[indice_min]:
                indice_min = j
        if indice_min != i:
            l[i], l[indice_min] = l[indice_min], l[i]
    return l
`,
          questions: [
            { question: "Liste après le passage i = 0 ?", answer: "[1, 2, 4, 5]" },
            { question: "Combien d'échanges effectifs au total ?", answer: "1" },
            { question: "Nombre de comparaisons `l[j] < l[indice_min]` pour n = 4 ?", answer: "6" },
          ],
          steps: [
            { explanation: "i = 0 : minimum 1 (indice 3) → échange avec 5.", memory: "[1, 2, 4, 5]" },
            { explanation: "i = 1 : minimum 2 (indice 1) → `indice_min == i`, pas d'échange.", memory: "[1, 2, 4, 5]" },
            { explanation: "i = 2 : minimum 4 (indice 2) → pas d'échange.", memory: "[1, 2, 4, 5]" },
            { explanation: "Comparaisons : 3 + 2 + 1 = 6 = $\\frac{n(n-1)}{2}$. En général $\\Theta(n^2)$, même si la liste est déjà triée." },
          ],
        },
      ],
    },
    {
      id: "fibonacci-4-versions",
      title: "Fibonacci en 4 versions (+ compteur d'appels)",
      difficulty: "Moyen",
      isPaperModeAvailable: true,
      tags: ["récursivité", "mémoïsation", "complexité", "TD5"],
      descriptionMarkdown: md`
TD5, exercice 3. $F_0 = 0$, $F_1 = 1$, $F_n = F_{n-1} + F_{n-2}$.

Écrire :

1. \`fibo(n)\` : récursive **naïve** ;
2. \`compte_appels(n)\` : renvoie le **nombre total d'appels** effectués par \`fibo(n)\` (variable globale remise à zéro, ou paramètre) ;
3. \`fibo_memo(n)\` : récursive **mémoïsée** (dictionnaire \`memo = {0: 0, 1: 1}\`) ;
4. \`fibo_liste(n)\` : **itérative**, renvoie la **liste** \`[F0, F1, ..., Fn]\` ;
5. \`fibo_opti(n)\` : itérative ne gardant que les **deux dernières valeurs**.

La console affiche, pour chaque test, le **nombre d'appels** de vos fonctions : comparez \`fibo(20)\` et \`fibo_memo(20)\` !
`,
      constraints: ["`fibo_opti(1000)` doit répondre instantanément.", "`compte_appels(8)` vaut 67."],
      hints: [
        "Compteur : `global appels` dans `fibo`, et dans `compte_appels` : `appels = 0`, `fibo(n)`, `return appels`.",
        "Mémoïsation : `if n not in memo: memo[n] = fibo_memo(n-1) + fibo_memo(n-2)` puis `return memo[n]`.",
        "Version optimisée : `a, b = 0, 1` puis `n` fois `a, b = b, a + b` ; renvoyer `a`.",
      ],
      starterCode: md`
appels = 0


def fibo(n):
    pass


def compte_appels(n):
    pass


memo = {0: 0, 1: 1}


def fibo_memo(n):
    pass


def fibo_liste(n):
    pass


def fibo_opti(n):
    pass
`,
      solutionCode: md`
appels = 0


def fibo(n):
    global appels
    appels += 1
    if n <= 1:
        return n
    return fibo(n - 1) + fibo(n - 2)


def compte_appels(n):
    global appels
    appels = 0
    fibo(n)
    return appels


memo = {0: 0, 1: 1}


def fibo_memo(n):
    if n not in memo:
        memo[n] = fibo_memo(n - 1) + fibo_memo(n - 2)
    return memo[n]


def fibo_liste(n):
    valeurs = [0, 1]
    for i in range(2, n + 1):
        valeurs.append(valeurs[i - 1] + valeurs[i - 2])
    return valeurs[: n + 1]


def fibo_opti(n):
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a
`,
      testCases: [
        T("fibo(10)", "55"),
        T("[compte_appels(n) for n in range(1, 9)]", "[1, 3, 5, 9, 15, 25, 41, 67]"),
        T("fibo_memo(50)", "12586269025"),
        T("fibo_liste(6)", "[0, 1, 1, 2, 3, 5, 8]"),
        T("fibo_opti(90)", "2880067194370816120"),
        H("fibo(0), fibo(1), fibo_memo(1), fibo_opti(0), fibo_opti(1)", "(0, 1, 1, 0, 1)"),
        H("fibo_liste(0)", "[0]"),
        H("len(str(fibo_opti(1000)))", "209", "F(1000) a 209 chiffres"),
        H("fibo_opti(1000) == fibo_liste(1000)[-1]", "True"),
        H("compte_appels(20)", "21891"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`Arbre d'appels de la version naïve. Répondez sans exécuter.`,
          code: md`
def fibo(n):
    if n <= 1:
        return n
    return fibo(n-1) + fibo(n-2)

fibo(4)
`,
          questions: [
            { question: "Nombre total d'appels pour `fibo(4)` ?", answer: "9" },
            { question: "Combien de fois `fibo(1)` est-il appelé ?", answer: "3" },
            { question: "Nombre d'appels pour `fibo(5)` ?", answer: "15" },
            { question: "Profondeur maximale de la pile d'appels pour `fibo(4)` ?", answer: "4" },
          ],
          steps: [
            { explanation: "On déroule l'arbre : chaque nœud > 1 a deux enfants.", memory: "fibo(4)\n├── fibo(3)\n│   ├── fibo(2)\n│   │   ├── fibo(1)\n│   │   └── fibo(0)\n│   └── fibo(1)\n└── fibo(2)\n    ├── fibo(1)\n    └── fibo(0)" },
            { explanation: "On compte 9 nœuds, dont 3 `fibo(1)` et 2 `fibo(0)`. Récurrence : $A(n) = 1 + A(n-1) + A(n-2)$, d'où $A(5) = 1 + 9 + 5 = 15$." },
            { explanation: "La branche la plus longue est 4 → 3 → 2 → 1 : 4 cadres empilés simultanément (profondeur $n$)." },
          ],
        },
      ],
    },
    {
      id: "tri-fusion",
      title: "Tri fusion (diviser pour régner)",
      difficulty: "Moyen",
      isPaperModeAvailable: false,
      tags: ["récursivité", "O(n log n)"],
      descriptionMarkdown: md`
1. \`fusion(g, d)\` reçoit deux listes **triées** et renvoie une **nouvelle** liste triée contenant tous leurs éléments, en $O(len(g) + len(d))$.
2. \`tri_fusion(l)\` renvoie une **nouvelle** liste triée (\`l\` n'est pas modifiée) :
   cas de base si \`len(l) <= 1\`, sinon couper au milieu, trier récursivement chaque moitié, fusionner.

\`\`\`python
fusion([1, 4, 9], [2, 3, 10])   # [1, 2, 3, 4, 9, 10]
tri_fusion([38, 27, 43, 3, 9, 82, 10])   # [3, 9, 10, 27, 38, 43, 82]
\`\`\`
`,
      constraints: ["$O(n \\log n)$.", "Ni `sort` ni `sorted`.", "La liste d'entrée n'est pas modifiée."],
      hints: [
        "Fusion : deux indices `i` et `j`, on ajoute le plus petit de `g[i]` et `d[j]`, puis on recopie le reste (`g[i:]`, `d[j:]`).",
        "`milieu = len(l) // 2`, puis `tri_fusion(l[:milieu])` et `tri_fusion(l[milieu:])` (le slicing crée des copies).",
      ],
      starterCode: md`
def fusion(g, d):
    pass


def tri_fusion(l):
    pass
`,
      solutionCode: md`
def fusion(g, d):
    res = []
    i = j = 0
    while i < len(g) and j < len(d):
        if g[i] <= d[j]:
            res.append(g[i])
            i += 1
        else:
            res.append(d[j])
            j += 1
    res.extend(g[i:])
    res.extend(d[j:])
    return res


def tri_fusion(l):
    if len(l) <= 1:
        return l[:]
    milieu = len(l) // 2
    return fusion(tri_fusion(l[:milieu]), tri_fusion(l[milieu:]))
`,
      testCases: [
        T("fusion([1, 4, 9], [2, 3, 10])", "[1, 2, 3, 4, 9, 10]"),
        T("tri_fusion([38, 27, 43, 3, 9, 82, 10])", "[3, 9, 10, 27, 38, 43, 82]"),
        H("fusion([], [1])", "[1]"),
        H("tri_fusion([])", "[]"),
        H("(lambda l: (tri_fusion(l), l)[1])([3, 1, 2])", "[3, 1, 2]", "l n'est pas modifiée"),
        H("tri_fusion([5, 1, 5, 1, 0])", "[0, 1, 1, 5, 5]"),
        H("tri_fusion(list(range(500, 0, -1))) == list(range(1, 501))", "True", "500 éléments"),
      ],
    },
    {
      id: "sac-a-dos",
      title: "Programmation dynamique : le sac à dos",
      difficulty: "Type Annale",
      isPaperModeAvailable: false,
      tags: ["programmation dynamique", "TD5"],
      descriptionMarkdown: md`
TD5, exercice 4. On dispose de $n$ objets de poids entiers $w_i$ et de valeurs $v_i$ ($i = 1..n$) et d'une capacité $W$.
On veut **maximiser la valeur totale** des objets choisis sans que leur poids total dépasse $W$ (chaque objet au plus une fois).

Écrire \`sac_a_dos(poids, valeurs, W)\` qui renvoie le couple \`(valeur_max, objets)\` où \`objets\` est la **liste triée des numéros (à partir de 1)** des objets choisis.

\`\`\`python
sac_a_dos([3, 4, 7, 8, 9], [4, 5, 1, 11, 23], 13)   # (28, [2, 5])
\`\`\`
`,
      constraints: ["Solution en programmation dynamique : $O(n \\times W)$.", "Les tests n'ont qu'un seul optimum."],
      hints: [
        "Tableau `T[i][w]` = meilleure valeur avec les `i` premiers objets et une capacité `w`.",
        "`T[i][w] = max(T[i-1][w], T[i-1][w - poids[i-1]] + valeurs[i-1])` si l'objet `i` rentre.",
        "Pour retrouver les objets : remonter depuis `T[n][W]` ; si `T[i][w] != T[i-1][w]`, l'objet `i` est pris et `w -= poids[i-1]`.",
      ],
      starterCode: md`
def sac_a_dos(poids, valeurs, W):
    pass
`,
      solutionCode: md`
def sac_a_dos(poids, valeurs, W):
    n = len(poids)
    T = [[0] * (W + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        for w in range(W + 1):
            T[i][w] = T[i - 1][w]
            if poids[i - 1] <= w:
                avec = T[i - 1][w - poids[i - 1]] + valeurs[i - 1]
                if avec > T[i][w]:
                    T[i][w] = avec
    objets = []
    w = W
    for i in range(n, 0, -1):
        if T[i][w] != T[i - 1][w]:
            objets.append(i)
            w -= poids[i - 1]
    return T[n][W], sorted(objets)
`,
      testCases: [
        T("sac_a_dos([3, 4, 7, 8, 9], [4, 5, 1, 11, 23], 13)", "(28, [2, 5])"),
        T("sac_a_dos([1, 3, 4, 5], [1, 4, 5, 7], 7)", "(9, [2, 3])"),
        H("sac_a_dos([2, 3], [5, 6], 0)", "(0, [])"),
        H("sac_a_dos([1, 2], [3, 4], 10)", "(7, [1, 2])", "tout rentre"),
        H("sac_a_dos([], [], 5)", "(0, [])"),
        H("sac_a_dos([5, 4, 6, 3], [10, 40, 30, 50], 10)", "(90, [2, 4])"),
      ],
    },
  ],
};

export default mod;
