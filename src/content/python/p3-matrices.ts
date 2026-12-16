import type { Module } from "../../lib/types.ts";
import { H, md, T } from "../md.ts";

const EX = "[[1, 0, 0, 3, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 8, 0, 0, 0], [4, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]]";
const EX_CREUX = "(5, 6, {(0, 0): 1, (0, 3): 3, (2, 2): 8, (3, 0): 4})";
const A = "(2, 3, {(0, 0): 4, (0, 2): -3, (1, 1): 5})";
const B = "(2, 3, {(0, 0): -4, (0, 1): 7, (1, 1): 2})";

const mod: Module = {
  id: "py-matrices",
  language: "python",
  chapterNumber: 3,
  title: "Matrices denses & matrices creuses",
  tagline: "TD3 Ex. 3 & 6 + corrigé « somme creuse et chaînage » : triplet (n, m, d), conversions, somme, produit.",
  lesson: {
    summaryMarkdown: md`
Ce chapitre suit le TD3 et sa correction « somme et chaînage » : deux façons de stocker une matrice, les conversions entre elles,
la somme, l'affichage et, pour aller jusqu'au sujet type annale, le produit de deux matrices creuses.

## 1. Deux représentations d'une même matrice

\`\`\`
1 0 0 3 0 0
0 0 0 0 0 0
0 0 8 0 0 0
4 0 0 0 0 0
0 0 0 0 0 0
\`\`\`

**Dense (liste de listes)** — chaque sous-liste est une ligne ; \`M[i][j]\` est le coefficient ligne \`i\`, colonne \`j\` :

\`\`\`python
[[1, 0, 0, 3, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 8, 0, 0, 0], [4, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]]
\`\`\`

**Creuse (triplet)** — \`(n, m, d)\` : \`n\` lignes, \`m\` colonnes, et un dictionnaire \`d\` dont les clés sont les couples \`(i, j)\`
et les valeurs **les seuls coefficients non nuls** :

\`\`\`python
(5, 6, {(0, 0): 1, (0, 3): 3, (2, 2): 8, (3, 0): 4})
\`\`\`

Deux conventions à respecter dans **tous** les exercices : **une clé absente vaut zéro**, et **on ne stocke jamais de zéro**.
Les indices commencent à 0. La mémoire passe de $n \times m$ cases à $O(nnz)$ (*number of non-zeros*).
On garde \`n\` et \`m\` dans le triplet car le dictionnaire seul ne dit pas la taille (une dernière ligne nulle n'y laisse aucune trace).

## 2. Créer une matrice de zéros : le piège

\`\`\`python-run
bon = [[0 for j in range(3)] for i in range(2)]   # 2 listes distinctes
piege = [[0] * 3] * 2                             # 2 fois LA MÊME liste !
bon[0][0] = 1
piege[0][0] = 1
print(bon)
print(piege)
\`\`\`

\`[[0] * 3] * 2\` copie **la référence** de la ligne, pas la ligne (voir chapitre 1) : modifier une ligne les modifie toutes.

## 3. Parcourir chaque représentation

**Dense : une double boucle sur les indices.** Les dimensions se lisent sur la liste : \`n = len(M)\` lignes, \`m = len(M[0])\` colonnes —
sauf si la matrice est vide (\`M[0]\` n'existe pas), d'où l'expression conditionnelle \`len(M[0]) if n > 0 else 0\`.

**Creuse : une seule boucle sur les non-nuls.** Chaque élément de \`d.items()\` est un couple \`((i, j), v)\` qu'on déballe directement.

\`\`\`python-run
def dense_vers_creux(M):
    n = len(M)
    m = len(M[0]) if n > 0 else 0
    d = {}
    for i in range(n):
        for j in range(m):
            if M[i][j] != 0:              # on ne stocke jamais de zéro
                d[(i, j)] = M[i][j]
    return (n, m, d)

def creux_vers_dense(n, m, d):
    M = [[0 for j in range(m)] for i in range(n)]
    for (i, j), v in d.items():           # déballage de la clé (i, j)
        M[i][j] = v
    return M

t = dense_vers_creux([[4, 0, -3], [0, 5, 0]])
print(t)
n, m, d = t                               # déballer le triplet
print(creux_vers_dense(n, m, d))
print(creux_vers_dense(*t))               # *t : passe les 3 éléments comme 3 arguments
\`\`\`

**À manipuler** : \`i\` avance d'un cran pendant que \`j\` balaie toute la ligne. Changez les valeurs et comparez le nombre de tests au nombre de valeurs stockées.

\`\`\`viz
matrice
\`\`\`

> **À pratiquer →** [Conversions dense ↔ creux](exo:conversions-dense-creux)

## 4. Somme de deux matrices creuses

**Vérifier les tailles et lever une erreur.** Additionner une matrice $2 \times 3$ et une $3 \times 2$ n'a pas de sens : la fonction **lève une exception**
avec \`raise ValueError("message")\`. L'exécution s'arrête là, et l'appelant voit l'erreur (les tests attendent \`raises ValueError\`).

**L'algorithme :**
1. partir d'une **copie** de \`d1\` (\`d1.copy()\` — surtout pas \`d = d1\`, qui abîmerait la première matrice) ;
2. pour chaque position de \`d2\`, ajouter son coefficient à \`d.get(position, 0)\` ;
3. si la somme vaut 0, **retirer** la clé (\`d.pop(position, None)\` ne plante pas si elle est absente), sinon l'enregistrer.

\`\`\`python-run
def ajoute(d, position, valeur):
    total = d.get(position, 0) + valeur
    if total != 0:
        d[position] = total
    else:
        d.pop(position, None)      # convention : pas de zéro stocké

d = {(0, 0): 4}
ajoute(d, (0, 0), -4)              # 4 + (-4) = 0 → clé supprimée
ajoute(d, (0, 1), 7)
print(d)

def verifie_tailles(t1, t2):
    if t1[0] != t2[0] or t1[1] != t2[1]:
        raise ValueError("Matrices de tailles differentes")
    return "tailles compatibles"

print(verifie_tailles((2, 3, {}), (2, 3, {})))
try:
    verifie_tailles((2, 3, {}), (3, 2, {}))
except ValueError as e:
    print("ValueError :", e)
\`\`\`

Coût : $O(k_1 + k_2)$ (la copie de \`d1\` puis un parcours de \`d2\`), au lieu de $O(nm)$ en dense.

> **À pratiquer →** [Somme de deux matrices creuses](exo:somme-creuse)

## 5. Chaîner les représentations (et mesurer le coût)

La correction du TD3 demande \`somme_par_creux(L1, L2)\` : additionner deux matrices **denses** en passant par le creux.
On **compose** les fonctions déjà écrites : \`dense_vers_creux\` (×2) → \`somme_creuse\` → \`creux_vers_dense\`.

| Étape | Coût |
|---|---|
| dense → creux | $O(nm)$ (on regarde toutes les cases) |
| somme creuse | $O(k_1 + k_2)$ |
| creux → dense | $O(nm + nnz)$ |
| **total du chaînage** | $O(nm)$ |
| somme dense directe | $O(nm)$ |

Même ordre de grandeur, mais le chaînage fait **plus de travail et utilise plus de mémoire** qu'une addition directe :
le creux n'est rentable que si les matrices sont **déjà** stockées en creux.

> **À pratiquer →** [Chaînage des représentations](exo:somme-par-creux)

## 6. Afficher une matrice alignée

Deux fonctions séparées, comme au TD : \`formater_dense\` **construit et renvoie** le texte (testable), \`afficher_dense\` se contente de l'**afficher**.

- \`f"{v:>3}"\` écrit \`v\` **aligné à droite** sur 3 caractères ; la largeur peut être une variable : \`f"{v:>{largeur}}"\`.
- \`" ".join(morceaux)\` recolle des **chaînes** avec un espace ; \`"\n".join(lignes)\` les met sur des lignes différentes.

\`\`\`python-run
largeur = 4
ligne = [1, -30, 8]
morceaux = [f"{v:>{largeur}}" for v in ligne]
print(morceaux)                    # ['   1', ' -30', '   8']
print(" ".join(morceaux))
print("\n".join(["ligne 1", "ligne 2"]))
\`\`\`

> **À pratiquer →** [Affichage aligné d'une matrice](exo:afficher-dense)

## 7. Produit de deux matrices creuses (type annale)

Rappel : si $A$ est $n \times p$ et $B$ est $p \times m$, alors $C = A \times B$ est $n \times m$ et
$C_{ij} = \sum_k A_{ik} \, B_{kj}$. Le produit n'existe que si **le nombre de colonnes de A = le nombre de lignes de B**.

En creux, un terme $A_{ik} B_{kj}$ n'est non nul que si $(i, k)$ est dans \`dA\` **et** $(k, j)$ est dans \`dB\`, avec **le même \`k\`**.
Plutôt que de tester toutes les paires, on **range d'abord B par ligne** : pour chaque \`k\`, la liste des \`(j, valeur)\` non nuls de la ligne \`k\`.

\`\`\`python-run
dB = {(0, 1): 2, (1, 0): 3, (1, 2): 5}

B_par_ligne = {}
for (k, j), v in dB.items():
    B_par_ligne.setdefault(k, []).append((j, v))   # crée [] la 1re fois, puis ajoute
print(B_par_ligne)                                  # {0: [(1, 2)], 1: [(0, 3), (2, 5)]}

dA = {(0, 1): 4}                                    # A[0][1] = 4 : il faut la ligne k = 1 de B
dC = {}
for (i, k), va in dA.items():
    for j, vb in B_par_ligne.get(k, []):            # ligne k de B (vide si absente)
        dC[(i, j)] = dC.get((i, j), 0) + va * vb    # on CUMULE : plusieurs k peuvent contribuer
print(dC)                                           # {(0, 0): 12, (0, 2): 20}
\`\`\`

\`d.setdefault(k, [])\` renvoie \`d[k]\` s'il existe, sinon crée \`d[k] = []\` et le renvoie : on peut enchaîner \`.append\`.
À la fin, des contributions peuvent s'annuler : on **filtre** les zéros pour respecter la convention, par exemple avec
\`{cle: v for cle, v in dC.items() if v != 0}\` (dictionnaire en compréhension).

> **À pratiquer →** [Produit de deux matrices creuses](exo:produit-creux)
`,
    cheatSheetTable: {
      caption: "Opérations utiles sur les matrices",
      headers: ["Écriture", "Rôle"],
      rows: [
        ["[[0 for j in range(m)] for i in range(n)]", "matrice n × m de zéros (lignes distinctes)"],
        ["n = len(M); m = len(M[0]) if n > 0 else 0", "dimensions d'une matrice dense"],
        ["n, m, d = t", "déballer un triplet"],
        ["creux_vers_dense(*t)", "passer les 3 éléments du triplet en arguments"],
        ["for (i, j), v in d.items():", "parcourir les seuls non-nuls"],
        ["d.get((i, j), 0)", "coefficient (i, j), 0 si absent"],
        ["d1.copy()", "copie (indispensable avant de modifier)"],
        ["d.pop((i, j), None)", "retirer une clé sans erreur si absente"],
        ["raise ValueError(\"...\")", "refuser des tailles incompatibles"],
        ["f\"{v:>{largeur}}\"", "aligner un nombre à droite sur largeur caractères"],
        ["\" \".join(l) / \"\\n\".join(l)", "recoller des chaînes (espace / retour à la ligne)"],
        ["d.setdefault(k, []).append(x)", "indexer B par ligne (produit creux)"],
        ["{c: v for c, v in d.items() if v != 0}", "retirer les zéros d'un dictionnaire"],
      ],
    },
    memoryNote: md`
**Trace de \`somme_creuse(A, B)\` (corrigé « somme et chaînage »)**

\`\`\`
A = (2, 3, {(0,0): 4, (0,2): -3, (1,1): 5})      B = (2, 3, {(0,0): -4, (0,1): 7, (1,1): 2})
d = copie de dA = {(0,0): 4, (0,2): -3, (1,1): 5}
(0,0) : 4 + (-4) = 0   → supprimer la clé (0,0)
(0,1) : 0 +   7  = 7   → ajouter (0,1): 7
(1,1) : 5 +   2  = 7   → remplacer par 7
résultat : (2, 3, {(0,2): -3, (1,1): 7, (0,1): 7})
\`\`\`

**Pièges :**
- \`d = d1\` puis modifier \`d\` → on **abîme** la première matrice (aliasing). Utiliser \`d1.copy()\`.
- Laisser \`(0,0): 0\` dans le résultat : la matrice est numériquement juste mais la **convention creuse** est violée.
- \`[[0] * m] * n\` : toutes les lignes sont le même objet.
- \`len(M[0])\` sur une matrice vide → \`IndexError\`.
- Produit : écrire \`dC[(i, j)] = va * vb\` au lieu de **cumuler** avec \`dC.get((i, j), 0) + ...\` → on perd des termes de la somme.
- Produit : tester \`pA != pB\` (colonnes de A / lignes de B), pas \`nA != nB\`.
`,
    interactiveExampleCode: md`
def somme_creuse(t1, t2):
    n1, m1, d1 = t1
    n2, m2, d2 = t2
    if n1 != n2 or m1 != m2:
        raise ValueError("Matrices de tailles differentes")
    d = d1.copy()
    for position in d2:
        valeur = d.get(position, 0) + d2[position]
        print(f"{position} : {d.get(position, 0):>2} + {d2[position]:>2} = {valeur}")
        if valeur != 0:
            d[position] = valeur
        else:
            d.pop(position, None)
    return (n1, m1, d)

A = (2, 3, {(0, 0): 4, (0, 2): -3, (1, 1): 5})
B = (2, 3, {(0, 0): -4, (0, 1): 7, (1, 1): 2})
print(somme_creuse(A, B))
`,
    quickQuiz: [
      {
        question: md`Quel triplet représente \`[[0, 2], [0, 0], [5, 0]]\` ?`,
        options: ["(2, 3, {(0, 1): 2, (2, 0): 5})", "(3, 2, {(0, 1): 2, (2, 0): 5})", "(3, 2, {(1, 0): 2, (0, 2): 5})", "(3, 2, {(0, 0): 0, (0, 1): 2, (2, 0): 5})"],
        correctIndex: 1,
        explanation: md`3 lignes, 2 colonnes ; le 2 est ligne 0 colonne 1, le 5 ligne 2 colonne 0. On ne stocke pas les zéros.`,
      },
      {
        question: md`\`M = [[0] * 2] * 2\` puis \`M[0][1] = 9\`. Que vaut \`M\` ?`,
        options: ["[[0, 9], [0, 0]]", "[[0, 9], [0, 9]]", "[[9, 9], [0, 0]]", "Erreur"],
        correctIndex: 1,
        explanation: md`\`* 2\` sur la liste externe duplique la **référence** : les deux lignes sont le même objet. Utiliser une compréhension.`,
      },
      {
        question: md`Complexité moyenne de la somme de deux matrices creuses contenant $k_1$ et $k_2$ coefficients non nuls ?`,
        options: ["O(n · m)", "O(k₁ · k₂)", "O(k₁ + k₂)", "O(1)"],
        correctIndex: 2,
        explanation: md`Copie de \`d1\` en $O(k_1)$ puis un accès dictionnaire $O(1)$ par clé de \`d2\` : $O(k_1 + k_2)$. On ne parcourt jamais les $n \times m$ positions.`,
      },
    ],
  },
  exercises: [
    {
      id: "conversions-dense-creux",
      title: "Conversions dense ↔ creux",
      difficulty: "Facile",
      isPaperModeAvailable: true,
      tags: ["matrice", "dict", "TD3"],
      descriptionMarkdown: md`
TD3, exercice 3, questions 1 et 2.

1. \`creux_vers_dense(n, m, d)\` retourne la matrice sous forme de **liste de listes** (créer d'abord une matrice \`n × m\` de zéros, puis poser les non-nuls).
2. \`dense_vers_creux(M)\` retourne le triplet \`(n, m, d)\` en ne gardant que les coefficients non nuls.

\`\`\`python
dense_vers_creux([[1, 0, 0, 3, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 8, 0, 0, 0], [4, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]])
# (5, 6, {(0, 0): 1, (0, 3): 3, (2, 2): 8, (3, 0): 4})
\`\`\`
`,
      constraints: ["`creux_vers_dense` : $O(nm + nnz)$.", "`dense_vers_creux([])` renvoie `(0, 0, {})`."],
      hints: ["`[[0 for j in range(m)] for i in range(n)]` — pas `[[0] * m] * n`.", "`m = len(M[0]) if n > 0 else 0`"],
      starterCode: md`
def creux_vers_dense(n, m, d):
    pass


def dense_vers_creux(M):
    pass
`,
      solutionCode: md`
def creux_vers_dense(n, m, d):
    M = [[0 for _ in range(m)] for _ in range(n)]
    for (i, j), v in d.items():
        M[i][j] = v
    return M


def dense_vers_creux(M):
    n = len(M)
    m = len(M[0]) if n > 0 else 0
    d = {}
    for i, ligne in enumerate(M):
        for j, v in enumerate(ligne):
            if v != 0:
                d[(i, j)] = v
    return (n, m, d)
`,
      testCases: [
        T(`dense_vers_creux(${EX})`, EX_CREUX, false, "dense_vers_creux(matrice du sujet)"),
        T(`creux_vers_dense(*${EX_CREUX})`, EX, false, "creux_vers_dense(5, 6, {(0, 0): 1, (0, 3): 3, (2, 2): 8, (3, 0): 4})"),
        H("dense_vers_creux([])", "(0, 0, {})"),
        H("creux_vers_dense(2, 2, {})", "[[0, 0], [0, 0]]"),
        H("(lambda M: (M[0].append(9), M[1])[1])(creux_vers_dense(2, 1, {}))", "[0]", "les lignes sont des listes distinctes"),
        H("dense_vers_creux([[0, -2.5], [0, 0]])", "(2, 2, {(0, 1): -2.5})"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`Sans exécuter : donnez le résultat de chaque appel.`,
          code: md`
t = dense_vers_creux([[4, 0, -3], [0, 5, 0]])
M = creux_vers_dense(2, 2, {(1, 0): 7})
`,
          questions: [
            { question: "Valeur de `t` ?", answer: "(2, 3, {(0, 0): 4, (0, 2): -3, (1, 1): 5})" },
            { question: "Valeur de `M` ?", answer: "[[0, 0], [7, 0]]" },
          ],
          steps: [
            { explanation: "2 lignes, 3 colonnes. Non-nuls : 4 en (0,0), -3 en (0,2), 5 en (1,1).", memory: "t = (2, 3, {(0, 0): 4, (0, 2): -3, (1, 1): 5})" },
            { explanation: "On crée `[[0, 0], [0, 0]]` puis on pose 7 en ligne 1, colonne 0.", memory: "M = [[0, 0],\n     [7, 0]]" },
          ],
        },
      ],
    },
    {
      id: "somme-creuse",
      title: "Somme de deux matrices creuses",
      difficulty: "Moyen",
      isPaperModeAvailable: true,
      tags: ["matrice", "dict.get", "copie", "TD3"],
      descriptionMarkdown: md`
TD3, exercice 3, question 3. Écrire \`somme_creuse(t1, t2)\` qui prend deux matrices de **même taille** en représentation creuse et retourne leur somme, **toujours en creux**.

- Si les tailles diffèrent : \`raise ValueError("Matrices de tailles differentes")\`.
- Si une somme vaut zéro, la clé ne doit **pas** apparaître dans le résultat.
- Les dictionnaires d'origine ne doivent **pas** être modifiés.

\`\`\`python
A = (2, 3, {(0, 0): 4, (0, 2): -3, (1, 1): 5})
B = (2, 3, {(0, 0): -4, (0, 1): 7, (1, 1): 2})
somme_creuse(A, B)   # (2, 3, {(0, 2): -3, (1, 1): 7, (0, 1): 7})
\`\`\`
`,
      constraints: ["$O(k_1 + k_2)$ : ne parcourez pas les $n \\times m$ positions."],
      hints: [
        "`d = d1.copy()` : partir de la première matrice.",
        "Pour chaque `position` de `d2` : `valeur = d.get(position, 0) + d2[position]`.",
        "Si `valeur == 0` : `d.pop(position, None)`, sinon `d[position] = valeur`.",
      ],
      starterCode: md`
def somme_creuse(t1, t2):
    pass
`,
      solutionCode: md`
def somme_creuse(t1, t2):
    n1, m1, d1 = t1
    n2, m2, d2 = t2
    if n1 != n2 or m1 != m2:
        raise ValueError("Matrices de tailles differentes")
    d = d1.copy()
    for position in d2:
        valeur = d.get(position, 0) + d2[position]
        if valeur != 0:
            d[position] = valeur
        else:
            d.pop(position, None)
    return (n1, m1, d)
`,
      testCases: [
        T(`somme_creuse(${A}, ${B})`, "(2, 3, {(0, 2): -3, (1, 1): 7, (0, 1): 7})", false, "somme_creuse(A, B)"),
        T("somme_creuse((1, 2, {(0, 0): 3}), (1, 2, {(0, 0): -3}))", "(1, 2, {})", false, "les coefficients s'annulent"),
        H("somme_creuse((1, 3, {(0, 0): 2}), (1, 3, {(0, 2): 8}))", "(1, 3, {(0, 0): 2, (0, 2): 8})"),
        H("(lambda d: (somme_creuse((1, 1, d), (1, 1, {(0, 0): 5})), d)[1])({(0, 0): 2})", "{(0, 0): 2}", "d1 n'est pas modifié"),
        H("somme_creuse((2, 2, {}), (3, 2, {}))", "raises ValueError", "tailles différentes"),
        H("somme_creuse((2, 2, {}), (2, 2, {}))", "(2, 2, {})"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`Complétez la trace du corrigé : on exécute \`somme_creuse(A, B)\` avec les matrices du cours. Donnez \`d\` après chaque clé de \`d2\`.`,
          code: md`
A = (2, 3, {(0, 0): 4, (0, 2): -3, (1, 1): 5})
B = (2, 3, {(0, 0): -4, (0, 1): 7, (1, 1): 2})
# d = d1.copy()
# pour (0, 0), puis (0, 1), puis (1, 1) ...
`,
          questions: [
            { question: "`d` après la clé (0, 0) ?", answer: "{(0, 2): -3, (1, 1): 5}" },
            { question: "Valeur stockée pour (1, 1) à la fin ?", answer: "7" },
            { question: "Matrice dense du résultat ?", answer: "[[0, 7, -3], [0, 7, 0]]" },
          ],
          steps: [
            { explanation: "Copie de `d1`.", memory: "d = {(0, 0): 4, (0, 2): -3, (1, 1): 5}" },
            { explanation: "(0, 0) : 4 + (-4) = 0 → on **supprime** la clé.", memory: "d = {(0, 2): -3, (1, 1): 5}" },
            { explanation: "(0, 1) : 0 + 7 = 7 → nouvelle clé.", memory: "d = {(0, 2): -3, (1, 1): 5, (0, 1): 7}" },
            { explanation: "(1, 1) : 5 + 2 = 7 → on remplace. (0, 2), présente seulement dans A, est inchangée.", memory: "d = {(0, 2): -3, (1, 1): 7, (0, 1): 7}\n\nC = [[0, 7, -3],\n     [0, 7,  0]]" },
          ],
        },
      ],
    },
    {
      id: "somme-par-creux",
      title: "Chaînage des représentations",
      difficulty: "Moyen",
      isPaperModeAvailable: true,
      tags: ["matrice", "composition", "complexité", "TD3"],
      descriptionMarkdown: md`
TD3, exercice 3, question 4. En **réutilisant** vos fonctions, écrire \`somme_par_creux(L1, L2)\` qui prend deux matrices **denses**
(listes de listes), calcule leur somme en passant par la représentation creuse, puis retourne le résultat en liste de listes.

\`\`\`python
somme_par_creux([[4, 0, -3], [0, 5, 0]], [[-4, 7, 0], [0, 2, 0]])   # [[0, 7, -3], [0, 7, 0]]
\`\`\`

Les fonctions \`dense_vers_creux\`, \`creux_vers_dense\` et \`somme_creuse\` sont à recopier dans votre code (versions des exercices précédents).
`,
      constraints: ["4 lignes suffisent pour `somme_par_creux`.", "Matrices de tailles différentes : `ValueError`."],
      hints: ["`t1 = dense_vers_creux(L1)`, idem pour `L2`.", "`creux_vers_dense(*somme_creuse(t1, t2))`"],
      starterCode: md`
def dense_vers_creux(M):
    pass


def creux_vers_dense(n, m, d):
    pass


def somme_creuse(t1, t2):
    pass


def somme_par_creux(L1, L2):
    pass
`,
      solutionCode: md`
def dense_vers_creux(M):
    n = len(M)
    m = len(M[0]) if n > 0 else 0
    d = {}
    for i in range(n):
        for j in range(m):
            if M[i][j] != 0:
                d[(i, j)] = M[i][j]
    return (n, m, d)


def creux_vers_dense(n, m, d):
    M = [[0 for _ in range(m)] for _ in range(n)]
    for (i, j), v in d.items():
        M[i][j] = v
    return M


def somme_creuse(t1, t2):
    n1, m1, d1 = t1
    n2, m2, d2 = t2
    if n1 != n2 or m1 != m2:
        raise ValueError("Matrices de tailles differentes")
    d = d1.copy()
    for position in d2:
        valeur = d.get(position, 0) + d2[position]
        if valeur != 0:
            d[position] = valeur
        else:
            d.pop(position, None)
    return (n1, m1, d)


def somme_par_creux(L1, L2):
    t1 = dense_vers_creux(L1)
    t2 = dense_vers_creux(L2)
    t = somme_creuse(t1, t2)
    return creux_vers_dense(*t)
`,
      testCases: [
        T("somme_par_creux([[4, 0, -3], [0, 5, 0]], [[-4, 7, 0], [0, 2, 0]])", "[[0, 7, -3], [0, 7, 0]]"),
        T("somme_par_creux([[1, 0], [0, 2]], [[-1, 4], [0, 3]])", "[[0, 4], [0, 5]]"),
        H("somme_par_creux([[1]], [[1, 2]])", "raises ValueError"),
        H("somme_par_creux([[0, 0]], [[0, 0]])", "[[0, 0]]"),
        H("somme_par_creux([[1, 2], [3, 4]], [[1, 1], [1, 1]])", "[[2, 3], [4, 5]]", "matrices pleines"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`Question de réflexion du TD : complexité du chaînage pour deux matrices $n \times m$ **pleines**.`,
          code: md`
def somme_par_creux(L1, L2):
    t1 = dense_vers_creux(L1)     # (a)
    t2 = dense_vers_creux(L2)     # (b)
    t = somme_creuse(t1, t2)      # (c)
    return creux_vers_dense(*t)   # (d)
`,
          questions: [
            { question: "Coût de l'étape (a) ?", answer: "O(nm)", accepted: ["O(n*m)", "O(n×m)"] },
            { question: "Ordre de grandeur du chaînage complet (au sens asymptotique) ?", answer: "O(nm)", accepted: ["O(n*m)", "O(n×m)"] },
            { question: "Est-il plus efficace qu'une addition directe pour des matrices pleines (oui/non) ?", answer: "non" },
          ],
          steps: [
            { explanation: "(a) et (b) examinent toutes les cases : $O(nm)$ chacune." },
            { explanation: "(c) parcourt les clés stockées : $O(k_1 + k_2)$, et pour une matrice pleine $k \\approx nm$." },
            { explanation: "(d) recrée toutes les cases : $O(nm + k)$. Total $O(nm)$ comme l'addition directe, mais avec **plusieurs parcours et structures intermédiaires** (clés tuples) : plus lent et plus gourmand en mémoire. Le creux n'est rentable que si les matrices sont **déjà** creuses." },
          ],
        },
      ],
    },
    {
      id: "afficher-dense",
      title: "Affichage aligné d'une matrice",
      difficulty: "Facile",
      isPaperModeAvailable: false,
      tags: ["f-string", "chaînes", "TD3"],
      descriptionMarkdown: md`
TD3, exercice 6, question 3. On veut afficher lisiblement une matrice dense (colonnes alignées).
Pour pouvoir tester, écrire \`formater_dense(M, largeur=3)\` qui **retourne** la chaîne d'affichage :
chaque coefficient est aligné **à droite** sur \`largeur\` caractères, les coefficients d'une ligne sont séparés par **un espace**,
et les lignes par \`"\n"\` (pas de saut de ligne final). Puis \`afficher_dense(M, largeur=3)\` affiche cette chaîne.

\`\`\`python
print(formater_dense([[1, 0, 12], [100, 2, 0]]))
#   1   0  12
# 100   2   0
\`\`\`
`,
      constraints: ["Une matrice vide donne la chaîne vide."],
      hints: ['`f"{v:>{largeur}}"` aligne `v` à droite.', '`" ".join(...)` pour une ligne, `"\\n".join(...)` pour l\'ensemble.'],
      starterCode: md`
def formater_dense(M, largeur=3):
    pass


def afficher_dense(M, largeur=3):
    print(formater_dense(M, largeur))
`,
      solutionCode: md`
def formater_dense(M, largeur=3):
    lignes = []
    for ligne in M:
        lignes.append(" ".join(f"{v:>{largeur}}" for v in ligne))
    return "\n".join(lignes)


def afficher_dense(M, largeur=3):
    print(formater_dense(M, largeur))
`,
      testCases: [
        T("formater_dense([[1, 0, 12], [100, 2, 0]])", '"  1   0  12\\n100   2   0"'),
        T("formater_dense([[5]], 1)", '"5"'),
        H("formater_dense([])", '""'),
        H("formater_dense([[1, -2], [30, 4]], 4)", '"   1   -2\\n  30    4"'),
      ],
    },
    {
      id: "produit-creux",
      title: "Produit de deux matrices creuses",
      difficulty: "Type Annale",
      isPaperModeAvailable: false,
      tags: ["matrice", "complexité", "TD3"],
      descriptionMarkdown: md`
TD3, exercice 6, question 4. Écrire \`produit_creux(A, B)\` qui calcule le produit $C = A \times B$ de deux matrices en représentation creuse
(\`A\` de taille $n \times p$, \`B\` de taille $p \times m$) et retourne le triplet \`(n, m, dC)\`.

$$C_{ij} = \sum_k A_{ik} \, B_{kj}$$

- Si le nombre de colonnes de \`A\` diffère du nombre de lignes de \`B\` : \`ValueError\`.
- Aucun zéro dans le résultat.

**Idée efficace** : indexer \`B\` par ligne (\`k → [(j, B[k, j]), ...]\`), puis pour chaque \`(i, k)\` non nul de \`A\`, accumuler sur les colonnes \`j\` disponibles.
`,
      constraints: ["Ne pas passer par des matrices denses.", "Coût bien inférieur à $O(nmp)$ quand les matrices sont creuses."],
      hints: [
        "`B_par_ligne.setdefault(k, []).append((j, vb))`",
        "`dC[(i, j)] = dC.get((i, j), 0) + va * vb`",
        "Nettoyer à la fin : `{cle: v for cle, v in dC.items() if v != 0}`.",
      ],
      starterCode: md`
def produit_creux(A, B):
    pass
`,
      solutionCode: md`
def produit_creux(A, B):
    nA, pA, dA = A
    pB, mB, dB = B
    if pA != pB:
        raise ValueError("Tailles incompatibles")
    B_par_ligne = {}
    for (k, j), vb in dB.items():
        B_par_ligne.setdefault(k, []).append((j, vb))
    dC = {}
    for (i, k), va in dA.items():
        for j, vb in B_par_ligne.get(k, []):
            dC[(i, j)] = dC.get((i, j), 0) + va * vb
    return (nA, mB, {cle: v for cle, v in dC.items() if v != 0})
`,
      testCases: [
        T("produit_creux((2, 2, {(0, 0): 1, (1, 1): 2}), (2, 2, {(0, 1): 3, (1, 0): 4}))", "(2, 2, {(0, 1): 3, (1, 0): 8})"),
        T("produit_creux((1, 2, {(0, 0): 1, (0, 1): 1}), (2, 1, {(0, 0): 2, (1, 0): -2}))", "(1, 1, {})", false, "compensation : pas de zéro stocké"),
        H("produit_creux((2, 3, {}), (2, 2, {}))", "raises ValueError"),
        H("produit_creux((2, 3, {(0, 0): 1, (0, 2): 2, (1, 1): 3}), (3, 2, {(0, 1): 4, (2, 1): 5, (1, 0): 6}))", "(2, 2, {(0, 1): 14, (1, 0): 18})"),
        H("produit_creux((3, 3, {(0, 0): 1, (1, 1): 1, (2, 2): 1}), (3, 1, {(2, 0): 7}))", "(3, 1, {(2, 0): 7})", "identité × vecteur"),
      ],
    },
  ],
};

export default mod;
