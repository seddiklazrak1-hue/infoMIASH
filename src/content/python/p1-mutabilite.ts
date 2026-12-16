import type { Module } from "../../lib/types.ts";
import { H, md, T } from "../md.ts";

const mod: Module = {
  id: "py-mutabilite",
  language: "python",
  chapterNumber: 1,
  title: "Types, références & mutabilité",
  tagline: "TD3 Ex. 1 & TD6 : mutation vs réaffectation, tuples immuables, fonctions pures ou à effet de bord.",
  lesson: {
    summaryMarkdown: md`
Ce chapitre explique **ce qui arrive à une liste ou à un dictionnaire quand on le passe à une fonction**, la question centrale du TD6.
Les quatre exercices de l'arène reprennent chaque section : bonus sur un bulletin, moyenne et séparation, registres d'absences, positions en tuples.

## 1. Une variable est un nom, pas une boîte

En Python, une variable **nomme un objet**. \`m = l\` ne copie rien : on obtient **deux noms pour le même objet**.

\`\`\`python-run
l = [1, 2, 3]
m = l              # m et l désignent LA MÊME liste
m.append(4)
print(l)           # [1, 2, 3, 4] : l « voit » la modification

c = l.copy()       # une vraie copie : un nouvel objet
c.append(5)
print(l, c)        # l n'a pas bougé
\`\`\`

Passer un argument à une fonction fait la même chose : **le paramètre est un nouveau nom pour l'objet de l'appelant**.
Tout dépend alors de ce que la fonction fait avec ce nom.

## 2. Mutation ou réaffectation ?

| | Exemples | Effet |
|---|---|---|
| **Mutation** (en place) | \`x.append(4)\`, \`x[1] = 3\`, \`d[k] = v\`, \`s.add(5)\` | modifie l'objet : **visible par tous les noms** qui le désignent, donc par l'appelant |
| **Réaffectation** | \`x = 3\`, \`x = x + [4]\` | fait pointer le nom \`x\` vers **un autre objet** ; l'objet de l'appelant n'est pas touché |

\`\`\`python-run
def f(x):
    x[1] = 3          # mutation : l'objet liste de l'appelant est modifié

def g(x):
    x = 3             # réaffectation du nom local x : sans effet dehors

l = [1, 2, 3]
f(l)
print(l)              # [1, 3, 3]

n = 4
g(n)
print(n)              # 4
\`\`\`

**À manipuler** : les flèches montrent quel objet chaque variable désigne. Dans « Muter ou réaffecter », comparez ce qui arrive à \`l\` après \`f(l)\`, puis après \`g(l)\`.

\`\`\`viz
memoire
\`\`\`

Une fonction qui **mute** son argument a un **effet de bord** : après l'appel, l'appelant ne retrouve pas son objet comme avant.

## 3. Fonction pure (\`_new\`) ou fonction en place (\`_inplace\`)

Le TD6 écrit chaque traitement en deux versions :

| | Version \`_new\` (pure) | Version \`_inplace\` (impure) |
|---|---|---|
| L'argument | n'est **pas** modifié | est **muté** |
| Le résultat | un **nouvel** objet, **retourné** | rien : la fonction renvoie \`None\` |
| Comme… | \`sorted(l)\`, \`l + [x]\` | \`l.sort()\`, \`l.append(x)\` |

**Sur une liste :**

\`\`\`python-run
def ajoute_absence_new(registre, nom):
    return registre + [nom]          # + construit une nouvelle liste

def ajoute_absence_inplace(registre, nom):
    registre.append(nom)             # mutation ; pas de return → None

r = ["Alice"]
r2 = ajoute_absence_new(r, "Bob")
print(r, r2)                                   # ['Alice'] ['Alice', 'Bob']
print(ajoute_absence_inplace(r, "Bob"), r)     # None ['Alice', 'Bob']
\`\`\`

**Sur un dictionnaire**, même logique. La version \`_new\` remplit un **dictionnaire vide** (schéma canonique : créer → parcourir → remplir → retourner) ;
la version \`_inplace\` réécrit les valeurs du dictionnaire reçu. Modifier les **valeurs** pendant qu'on parcourt les clés est permis
(ajouter ou supprimer des **clés** pendant le parcours, non).

\`\`\`python-run
def double_new(d):
    res = {}
    for cle, val in d.items():
        res[cle] = val * 2
    return res

def double_inplace(d):
    for cle in d:
        d[cle] = d[cle] * 2

d = {"a": 1, "b": 5}
print(double_new(d), d)       # nouveau dict ; d intact
double_inplace(d)
print(d)                      # d modifié
\`\`\`

> **À pratiquer →** [Bulletin : ajouter un bonus (new vs inplace)](exo:bonus-new-inplace) · [Groupes et registres d'absences](exo:groupes-registres)

## 4. Petites opérations en place sur les listes

\`\`\`python-run
L = ["Alice", "Bob", "Chloé"]

L[0], L[2] = L[2], L[0]          # échange de deux cases en UNE ligne (mutation)
print(L)

nom = "Dan"
if nom not in L:                 # n'ajouter que si absent
    L.append(nom)
print(L)

registre = ["Bob", "Alice", "Bob", "Bob"]
print(registre.count("Bob"))     # nombre d'apparitions : 3
\`\`\`

**Paramètre par défaut.** \`def sanction(registre, nom, seuil=3):\` : si l'appelant ne donne pas \`seuil\`, il vaut \`3\`.
\`sanction(r, "Bob")\` et \`sanction(r, "Bob", 5)\` sont tous deux valides. Une fonction peut **renvoyer directement une comparaison** :
\`return registre.count(nom) >= seuil\` renvoie \`True\` ou \`False\`.

> **À pratiquer →** [Groupes et registres d'absences](exo:groupes-registres) (\`swap_in_list\`, \`ajoute_si_absent\`, \`sanction\`)

## 5. Moyenne et retours multiples

\`sum(d.values())\` additionne les valeurs d'un dictionnaire, \`len(d)\` donne le nombre de paires. Sur un dictionnaire **vide**, la division lèverait \`ZeroDivisionError\` :
on traite ce cas **avant** (le TD demande de renvoyer \`None\`).

Pour « renvoyer deux listes », on écrit \`return admis, non_admis\` : Python renvoie **un tuple**, que l'appelant **déballe**.

\`\`\`python-run
def moyenne(notes):
    if len(notes) == 0:
        return None
    return sum(notes.values()) / len(notes)

def min_max(notes):
    valeurs = list(notes.values())
    return min(valeurs), max(valeurs)      # un tuple de deux éléments

notes = {"Alice": 15, "Bob": 8, "Chloé": 12}
print(moyenne(notes), moyenne({}))
bas, haut = min_max(notes)                 # déballage
print(bas, haut, min_max(notes))
\`\`\`

> **À pratiquer →** [Moyenne et séparation admis / non admis](exo:moyenne-separe)

## 6. Tuples : immuables, donc utilisables comme clés ou éléments d'ensemble

- **Modifiables (mutables)** : \`list\`, \`dict\`, \`set\` — risque d'effet de bord.
- **Immuables** : \`int\`, \`float\`, \`bool\`, \`str\`, \`tuple\` — \`t[0] = 4\` lève \`TypeError\`.

Seuls les objets immuables sont **hachables** : ils peuvent être **clé de dictionnaire** ou **élément d'un ensemble**.
Une position \`[ligne, colonne]\` stockée en liste ne peut donc pas entrer dans un \`set\` : on la convertit avec \`tuple(...)\`.

\`\`\`python-run
p = [2, 3]
# {p}                         # TypeError: unhashable type: 'list'
cases = set()
cases.add(tuple(p))           # (2, 3) est hachable
cases.add((2, 3))             # doublon : ignoré
print(cases)

ligne, colonne = (2, 3)       # déballage d'un tuple
nouvelle = (ligne + 1, colonne - 1)   # on ne modifie pas un tuple : on en crée un autre
print(nouvelle)
\`\`\`

> **À pratiquer →** [Tuples hachables : positions uniques](exo:tuples-ensembles)
`,
    cheatSheetTable: {
      caption: "Mutation ou nouvel objet ? (ce qu'utilisent les exercices)",
      headers: ["Écriture", "Type", "Mute l'objet ?", "Renvoie"],
      rows: [
        ["m = l", "tous", "Non (2e nom)", "—"],
        ["l.copy() / dict(d)", "list / dict", "Non", "une copie"],
        ["l.append(x)", "list", "Oui", "None"],
        ["l + [x]", "list", "Non", "nouvelle liste"],
        ["l.sort() / sorted(l)", "list", "Oui / Non", "None / nouvelle liste"],
        ["L[i], L[j] = L[j], L[i]", "list", "Oui (échange)", "—"],
        ["x not in L / L.count(x)", "list", "Non", "bool / int"],
        ["d[k] = v", "dict", "Oui", "—"],
        ["sum(d.values()) / len(d)", "dict", "Non", "somme / taille"],
        ["return a, b  →  x, y = f()", "tuple", "—", "un tuple, déballé"],
        ["s.add(x)", "set", "Oui", "None"],
        ["tuple(l)", "list → tuple", "Non", "tuple (hachable)"],
        ["t[i] = v", "tuple / str", "Impossible", "TypeError"],
      ],
    },
    memoryNote: md`
**Schéma mémoire de \`f(l)\` avec \`x[1] = 3\` :**

\`\`\`
 appelant            fonction f
   l ──┐               x ──┐
       └──► [ 1 , 2 , 3 ] ◄┘        x[1] = 3   →   [ 1 , 3 , 3 ]   (vu par l aussi)
\`\`\`

**Avec \`x = 3\` :** le nom local \`x\` se détache de l'objet et pointe vers l'entier \`3\` ; l'objet de l'appelant n'a pas bougé.

\`\`\`
   n ───► 4            x ───► 3
\`\`\`

**\`ajoute_bonus_new\` vs \`ajoute_bonus_inplace\` :**

\`\`\`
new     : notes ───► {"Alice": 12}        res ───► {"Alice": 14}   (deux objets)
inplace : notes ───► {"Alice": 14}                                  (un seul objet, modifié ; retour None)
\`\`\`

**Pièges classiques (contrôle) :**
- \`m = l\` **n'est pas** une copie → \`m.append(0)\` modifie aussi \`l\`.
- \`l = l.sort()\` met \`None\` dans \`l\` ; \`r = ajoute_absence_inplace(...)\` aussi.
- Une version \`_new\` qui fait \`res = notes\` puis modifie \`res\` est en réalité une version **en place**.
- \`sum(...) / len(...)\` sur un dictionnaire vide → \`ZeroDivisionError\`.
- \`(5)\` est un entier ; le tuple à un élément s'écrit \`(5,)\`.
`,
    interactiveExampleCode: md`
notes = {"Alice": 12, "Bob": 8}
alias = notes                 # même objet !
copie = dict(notes)           # nouvel objet

alias["Bob"] = 10
print(notes)                  # {'Alice': 12, 'Bob': 10}
print(copie)                  # {'Alice': 12, 'Bob': 8}
print(alias is notes, copie is notes)

t = (3, "abc", 2.5)
try:
    t[2] = 4
except TypeError as e:
    print("TypeError :", e)
`,
    quickQuiz: [
      {
        question: md`Que affiche ce code ?
\`\`\`python
def f(x):
    x.append(4)
    x = [0]
l = [1, 2]
f(l)
print(l)
\`\`\``,
        options: ["[1, 2]", "[1, 2, 4]", "[0]", "[0, 4]"],
        correctIndex: 1,
        explanation: md`\`x.append(4)\` **mute** l'objet partagé avec \`l\`. Ensuite \`x = [0]\` réaffecte seulement le nom local : \`l\` vaut \`[1, 2, 4]\`.`,
      },
      {
        question: md`Laquelle de ces valeurs peut être **clé** d'un dictionnaire ?`,
        options: ["[0, 1]", "{0, 1}", "(0, 1)", "{0: 1}"],
        correctIndex: 2,
        explanation: md`Une clé doit être **hachable** donc immuable : le tuple \`(0, 1)\` convient (c'est la clé des matrices creuses). Listes, ensembles et dictionnaires sont modifiables.`,
      },
      {
        question: md`Après \`l = [3, 1, 2]\` puis \`l = l.sort()\`, que vaut \`l\` ?`,
        options: ["[1, 2, 3]", "[3, 1, 2]", "None", "Erreur"],
        correctIndex: 2,
        explanation: md`\`sort()\` trie **en place** et renvoie \`None\` ; on réaffecte donc \`l\` à \`None\`. Écrire \`l.sort()\` seul, ou \`l = sorted(l)\`.`,
      },
    ],
  },
  exercises: [
    {
      id: "bonus-new-inplace",
      title: "Bulletin : ajouter un bonus (new vs inplace)",
      difficulty: "Facile",
      isPaperModeAvailable: true,
      tags: ["dict", "effet de bord", "TD6"],
      descriptionMarkdown: md`
On manipule des notes sur 20 dans un dictionnaire \`{nom: note}\` (TD6, partie 1.1c). On veut ajouter des points à tout le monde, de deux façons :

1. \`ajoute_bonus_new(notes, bonus)\` **retourne un nouveau dictionnaire** dont les valeurs sont les notes majorées du bonus. \`notes\` ne doit **pas** être modifié.
2. \`ajoute_bonus_inplace(notes, bonus)\` **modifie en place** le dictionnaire passé en paramètre et ne retourne rien.

\`\`\`python
notes = {"Alice": 12, "Bob": 8}
n2 = ajoute_bonus_new(notes, 1)   # n2 == {"Alice": 13, "Bob": 9}, notes inchangé
ajoute_bonus_inplace(notes, 1)    # notes == {"Alice": 13, "Bob": 9}
\`\`\`
`,
      constraints: ["Temps $O(n)$ pour $n$ étudiants.", "Pas de copie inutile dans la version en place."],
      hints: [
        "Version new : schéma canonique — créer `res = {}`, parcourir `notes.items()`, remplir `res[nom] = note + bonus`, retourner `res`.",
        "Version inplace : parcourir `notes` et réaffecter `notes[nom] = notes[nom] + bonus`. Modifier les **valeurs** pendant le parcours des clés est autorisé (pas ajouter/supprimer des clés).",
      ],
      starterCode: md`
def ajoute_bonus_new(notes, bonus):
    pass


def ajoute_bonus_inplace(notes, bonus):
    pass
`,
      solutionCode: md`
def ajoute_bonus_new(notes, bonus):
    res = {}
    for nom, note in notes.items():
        res[nom] = note + bonus
    return res


def ajoute_bonus_inplace(notes, bonus):
    for nom in notes:
        notes[nom] = notes[nom] + bonus
`,
      testCases: [
        T('ajoute_bonus_new({"Alice": 12, "Bob": 8}, 1)', '{"Alice": 13, "Bob": 9}'),
        T('(lambda n: (ajoute_bonus_new(n, 2), n)[1])({"Alice": 12})', '{"Alice": 12}', false, "notes est-il intact après ajoute_bonus_new(notes, 2) ?"),
        T('(lambda n: (ajoute_bonus_inplace(n, 1), n))({"Alice": 12, "Bob": 8})', '(None, {"Alice": 13, "Bob": 9})', false, "(valeur retournée, notes) après ajoute_bonus_inplace(notes, 1)"),
        H("ajoute_bonus_new({}, 3)", "{}"),
        H('(lambda n: ajoute_bonus_new(n, 0) is not n)({"A": 1})', "True", "ajoute_bonus_new renvoie un NOUVEL objet"),
        H('(lambda n: (ajoute_bonus_inplace(n, 0.5), n)[1])({"Chloé": 15, "David": 17})', '{"Chloé": 15.5, "David": 17.5}'),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`TD3, partie B — **prédisez** l'affichage de chaque programme, sans l'exécuter.`,
          code: md`
# Programme 1
def f(x):
    x[1] = 3

l = [1, 2, 3]
f(l)
print(l)

# Programme 2
def g(x):
    x = 3

m = 4
g(m)
print(m)
`,
          questions: [
            { question: "Affichage du programme 1 ?", answer: "[1, 3, 3]" },
            { question: "Affichage du programme 2 ?", answer: "4" },
            { question: "Quel mot désigne ce qui se passe dans `f` : mutation ou réaffectation ?", answer: "mutation" },
          ],
          steps: [
            { explanation: "`l` nomme la liste `[1, 2, 3]`. À l'appel `f(l)`, le paramètre `x` devient un **second nom** pour la même liste.", memory: "l ──┐\nx ──┴──► [1, 2, 3]" },
            { explanation: "`x[1] = 3` **mute** l'objet : la case d'indice 1 reçoit 3. Comme `l` désigne le même objet, `print(l)` affiche `[1, 3, 3]`.", memory: "l ──┐\nx ──┴──► [1, 3, 3]" },
            { explanation: "Programme 2 : `x = 3` **réaffecte** le nom local `x` vers l'entier 3. L'objet désigné par `m` n'est jamais touché (et un int est immuable de toute façon) : `print(m)` affiche `4`.", memory: "m ───► 4\nx ───► 3   (nom local, disparaît à la fin de g)" },
          ],
        },
      ],
    },
    {
      id: "moyenne-separe",
      title: "Moyenne et séparation admis / non admis",
      difficulty: "Facile",
      isPaperModeAvailable: true,
      tags: ["dict", "tuple", "retours multiples", "TD6"],
      descriptionMarkdown: md`
TD6, partie 1.1 a) et b).

1. \`moyenne(notes)\` retourne la moyenne des valeurs du dictionnaire \`notes\`, et \`None\` si le dictionnaire est vide.
2. \`separe_etudiants(notes)\` retourne **le tuple** \`(admis, non_admis)\` : deux listes de noms (dans l'ordre du dictionnaire), avec un seuil à 10 (une note de 10 est admise).

\`\`\`python
notes = {"Alice": 12, "Bob": 8, "Chloé": 15, "David": 10}
moyenne(notes)            # 11.25
admis, non_admis = separe_etudiants(notes)
# admis == ["Alice", "Chloé", "David"], non_admis == ["Bob"]
\`\`\`
`,
      constraints: ["Un seul parcours du dictionnaire par fonction.", "`return a, b` renvoie un tuple."],
      hints: ["`sum(notes.values()) / len(notes)` — mais attention à la division par zéro.", "Créer deux listes vides, parcourir `notes.items()`, ajouter le nom dans la bonne liste, puis `return admis, non_admis`."],
      starterCode: md`
def moyenne(notes):
    pass


def separe_etudiants(notes):
    pass
`,
      solutionCode: md`
def moyenne(notes):
    if len(notes) == 0:
        return None
    return sum(notes.values()) / len(notes)


def separe_etudiants(notes):
    admis = []
    non_admis = []
    for nom, note in notes.items():
        if note >= 10:
            admis.append(nom)
        else:
            non_admis.append(nom)
    return admis, non_admis
`,
      testCases: [
        T('moyenne({"Alice": 12, "Bob": 8, "Chloé": 15, "David": 10})', "11.25"),
        T('separe_etudiants({"Alice": 12, "Bob": 8, "Chloé": 15, "David": 10})', '(["Alice", "Chloé", "David"], ["Bob"])'),
        H("moyenne({})", "None"),
        H("separe_etudiants({})", "([], [])"),
        H('separe_etudiants({"Eve": 9.99, "Fred": 10.0})', '(["Fred"], ["Eve"])'),
        H('moyenne({"Alice": 12, "Bob": 8, "Chloé": 15, "David": 17})', "13.0"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`On exécute ce code. Donnez les valeurs demandées.`,
          code: md`
def separe(notes):
    a, b = [], []
    for nom, note in notes.items():
        (a if note >= 10 else b).append(nom)
    return a, b

r = separe({"Alice": 12, "Bob": 8})
x, y = r
print(type(r).__name__, len(r))
`,
          questions: [
            { question: "Que vaut `y` ?", answer: "['Bob']", accepted: ['["Bob"]'] },
            { question: "Qu'affiche le `print` ?", answer: "tuple 2" },
          ],
          steps: [
            { explanation: "`return a, b` construit **un seul objet** : le tuple `(a, b)`.", memory: "r ───► ( ['Alice'] , ['Bob'] )" },
            { explanation: "`x, y = r` **déballe** le tuple : `x` nomme `['Alice']`, `y` nomme `['Bob']`. `type(r).__name__` vaut `'tuple'` et `len(r)` vaut 2." },
          ],
        },
      ],
    },
    {
      id: "groupes-registres",
      title: "Groupes et registres d'absences (pur vs impur)",
      difficulty: "Moyen",
      isPaperModeAvailable: true,
      tags: ["list", "effet de bord", "TD6"],
      descriptionMarkdown: md`
TD6, partie 2. Un groupe est une liste de noms, un registre d'absences une liste où un nom apparaît une fois par absence.

1. \`swap_in_list(L, i, j)\` permute **en place** \`L[i]\` et \`L[j]\` (ne retourne rien).
2. \`ajoute_si_absent(L, nom)\` ajoute \`nom\` à \`L\` **seulement s'il n'y est pas** (en place, ne retourne rien).
3. \`ajoute_absence_new(registre, nom)\` retourne un **nouveau** registre (l'ancien n'est pas modifié).
4. \`ajoute_absence_inplace(registre, nom)\` modifie le registre **en place** (ne retourne rien).
5. \`sanction(registre, nom, seuil=3)\` retourne \`True\` si \`nom\` apparaît **au moins** \`seuil\` fois dans le registre.
`,
      constraints: ["`registre.count(nom)` est en $O(n)$.", "Les versions « en place » renvoient `None`."],
      hints: [
        "L'échange Python : `L[i], L[j] = L[j], L[i]`.",
        "`registre + [nom]` crée une nouvelle liste ; `registre.append(nom)` mute.",
        "Paramètre par défaut : `def sanction(registre, nom, seuil=3):`.",
      ],
      starterCode: md`
def swap_in_list(L, i, j):
    pass


def ajoute_si_absent(L, nom):
    pass


def ajoute_absence_new(registre, nom):
    pass


def ajoute_absence_inplace(registre, nom):
    pass


def sanction(registre, nom, seuil=3):
    pass
`,
      solutionCode: md`
def swap_in_list(L, i, j):
    L[i], L[j] = L[j], L[i]


def ajoute_si_absent(L, nom):
    if nom not in L:
        L.append(nom)


def ajoute_absence_new(registre, nom):
    return registre + [nom]


def ajoute_absence_inplace(registre, nom):
    registre.append(nom)


def sanction(registre, nom, seuil=3):
    return registre.count(nom) >= seuil
`,
      testCases: [
        T('(lambda L: (swap_in_list(L, 0, 2), L))(["Alice", "Bob", "Chloé", "David"])', '(None, ["Chloé", "Bob", "Alice", "David"])', false, "(retour, groupe) après swap_in_list(groupe, 0, 2)"),
        T('(lambda L: (ajoute_si_absent(L, "Bob"), ajoute_si_absent(L, "Eve"), L)[2])(["Alice", "Bob"])', '["Alice", "Bob", "Eve"]', false, 'groupe après ajoute_si_absent "Bob" puis "Eve"'),
        T('(lambda r: (ajoute_absence_new(r, "Bob"), r))(["Alice"])', '(["Alice", "Bob"], ["Alice"])', false, "(nouveau registre, ancien registre)"),
        T('sanction(["Bob", "Alice", "Bob", "Bob"], "Bob")', "True"),
        H('(lambda r: (ajoute_absence_inplace(r, "Bob"), r))(["Alice"])', '(None, ["Alice", "Bob"])'),
        H('sanction(["Bob", "Bob"], "Bob")', "False"),
        H('sanction(["Bob", "Bob"], "Bob", 2)', "True"),
        H('(lambda L: (swap_in_list(L, 1, 1), L)[1])([1, 2, 3])', "[1, 2, 3]"),
        H('(lambda r: ajoute_absence_new(r, "X") is not r)([])', "True"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`TD6 2.2 c) — comparez les deux politiques. Donnez l'état des variables à la fin.`,
          code: md`
r = ["Alice"]
r2 = r
r3 = r + ["Bob"]
r2.append("Chloé")
`,
          questions: [
            { question: "Que vaut `r` ?", answer: "['Alice', 'Chloé']" },
            { question: "Que vaut `r3` ?", answer: "['Alice', 'Bob']" },
            { question: "`r2 is r` vaut-il True ou False ?", answer: "True" },
          ],
          steps: [
            { explanation: "`r2 = r` : deux noms, **un seul** objet liste.", memory: "r  ──┐\nr2 ──┴──► ['Alice']" },
            { explanation: "`r + ['Bob']` construit **une nouvelle liste** : `r3` est indépendant.", memory: "r3 ───► ['Alice', 'Bob']" },
            { explanation: "`r2.append('Chloé')` mute l'objet partagé : `r` vaut aussi `['Alice', 'Chloé']`. `r3` n'a pas changé.", memory: "r  ──┐\nr2 ──┴──► ['Alice', 'Chloé']\nr3 ───► ['Alice', 'Bob']" },
          ],
        },
      ],
    },
    {
      id: "tuples-ensembles",
      title: "Tuples hachables : positions uniques",
      difficulty: "Facile",
      isPaperModeAvailable: true,
      tags: ["tuple", "set", "TD3"],
      descriptionMarkdown: md`
TD3, exercice 5. On reçoit des positions sous forme de **listes** \`[ligne, colonne]\` (avec des doublons).
Écrire \`positions_uniques(positions)\` qui retourne l'**ensemble** des positions distinctes, chaque position étant un **tuple** \`(ligne, colonne)\`.

\`\`\`python
positions_uniques([[0, 1], [2, 2], [0, 1]])   # {(0, 1), (2, 2)}
\`\`\`

Puis écrire \`deplace(p, dl, dc)\` qui retourne un **nouveau tuple** décalé de \`dl\` lignes et \`dc\` colonnes (un tuple ne se modifie pas).
`,
      constraints: ["Une liste ne peut pas être élément d'un `set` : il faut la convertir."],
      hints: ["`tuple([0, 1])` donne `(0, 1)`.", "Créer `res = set()` (et non `{}` !), puis `res.add(tuple(p))`."],
      starterCode: md`
def positions_uniques(positions):
    pass


def deplace(p, dl, dc):
    pass
`,
      solutionCode: md`
def positions_uniques(positions):
    res = set()
    for p in positions:
        res.add(tuple(p))
    return res


def deplace(p, dl, dc):
    ligne, colonne = p
    return (ligne + dl, colonne + dc)
`,
      testCases: [
        T("positions_uniques([[0, 1], [2, 2], [0, 1]])", "{(0, 1), (2, 2)}"),
        T("deplace((1, 2), 1, -1)", "(2, 1)"),
        H("positions_uniques([])", "set()"),
        H("type(positions_uniques([[1, 1]]))", "set"),
        H("(lambda p: (deplace(p, 1, 1), p))((0, 0))", "((1, 1), (0, 0))"),
      ],
      paperTasks: [
        {
          kind: "debug",
          prompt: md`TD3 Ex. 5 — sans exécuter : quelles lignes provoquent une erreur, et laquelle ?`,
          code: md`
s = set()
s.add((1, 2))
s.add((1, (2, 3)))
s.add([1, 2])
t = (3, "abc", 2.5)
t[2] = 4
`,
          questions: [
            { question: "Numéro de la première ligne qui lève une erreur ?", answer: "4" },
            { question: "Type de cette erreur ?", answer: "TypeError" },
            { question: "La ligne 6 lèverait-elle aussi une erreur (oui/non) ?", answer: "oui" },
          ],
          steps: [
            { explanation: "Lignes 2 et 3 : un tuple est hachable si **tous** ses éléments le sont — c'est le cas de `(1, 2)` et `(1, (2, 3))`." },
            { explanation: "Ligne 4 : une liste est modifiable donc **non hachable** → `TypeError: unhashable type: 'list'`." },
            { explanation: "Ligne 6 : un tuple est immuable → `TypeError: 'tuple' object does not support item assignment`." },
          ],
        },
      ],
    },
  ],
};

export default mod;
