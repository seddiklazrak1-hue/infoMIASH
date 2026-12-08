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
## Une variable est un nom, pas une boîte

En Python, une variable **nomme un objet**. \`m = l\` ne copie rien : on obtient **deux noms pour le même objet**.
Passer un argument à une fonction fait la même chose : le paramètre est un **nouveau nom pour l'objet de l'appelant**.

Il faut donc distinguer deux opérations :

| | Exemple | Effet |
|---|---|---|
| **Mutation** (en place) | \`x.append(4)\`, \`x[1] = 3\`, \`d[k] = v\`, \`s.add(5)\` | modifie l'objet : **visible par tous les noms** qui le désignent |
| **Réaffectation** | \`x = 3\`, \`x = x + [4]\` | fait pointer le nom \`x\` vers **un autre objet** ; l'ancien objet n'est pas touché |

\`\`\`python-run
def f(x):
    x[1] = 3          # mutation : l'objet liste est modifié

def g(x):
    x = 3             # réaffectation du nom local x

l = [1, 2, 3]
f(l)
print(l)              # [1, 3, 3]

n = 4
g(n)
print(n)              # 4
\`\`\`

## Modifiables ou immuables ?

- **Modifiables (mutables)** : \`list\`, \`dict\`, \`set\` — risque d'**effet de bord** dans une fonction.
- **Immuables** : \`int\`, \`float\`, \`bool\`, \`str\`, \`tuple\` — impossible de les modifier élément par élément.

\`t[2] = 4\` sur un tuple lève \`TypeError: 'tuple' object does not support item assignment\`.
De même \`s[3] = 'a'\` sur une chaîne : on **construit une nouvelle chaîne** (slicing, \`replace\`, \`join\`…).

Un tuple est **hachable** si tous ses éléments le sont : il peut être **clé de dictionnaire** ou **élément d'un ensemble**
(coordonnées \`(i, j)\`, dates…). Une liste, jamais : \`{[1, 2]}\` → \`TypeError: unhashable type: 'list'\`.

## Fonction pure ou fonction « en place » ?

Le TD6 compare deux politiques :

- **Version \`_new\` (pure)** : on construit un **nouvel** objet et on le **retourne** ; l'argument n'est pas modifié.
- **Version \`_inplace\` (impure)** : on **mute** l'argument et on ne retourne rien (\`None\`), comme \`list.sort()\`.

\`\`\`python-run
def ajoute_absence_new(registre, nom):
    return registre + [nom]          # + crée une nouvelle liste

def ajoute_absence_inplace(registre, nom):
    registre.append(nom)             # mutation, renvoie None

r = ["Alice"]
r2 = ajoute_absence_new(r, "Bob")
print(r, r2)                         # ['Alice'] ['Alice', 'Bob']
print(ajoute_absence_inplace(r, "Bob"), r)   # None ['Alice', 'Bob']
\`\`\`

Pour éviter un effet de bord involontaire : travailler sur une **copie** (\`l.copy()\`, \`list(l)\`, \`dict(d)\`) ou utiliser des types immuables.

## Retours multiples = un tuple

\`return admis, non_admis\` renvoie **un tuple** ; on le déballe avec \`a, b = f(...)\`.
`,
    cheatSheetTable: {
      caption: "Mutation ou nouvel objet ?",
      headers: ["Écriture", "Type", "Mute l'objet ?", "Renvoie"],
      rows: [
        ["l.append(x) / l.extend(t)", "list", "Oui", "None"],
        ["l.sort()", "list", "Oui", "None"],
        ["sorted(l)", "list", "Non", "nouvelle liste"],
        ["l + [x]", "list", "Non", "nouvelle liste"],
        ["l[i], l[j] = l[j], l[i]", "list", "Oui (échange)", "—"],
        ["d[k] = v / d.pop(k)", "dict", "Oui", "— / la valeur"],
        ["{**d, k: v} / dict(d)", "dict", "Non", "nouveau dict"],
        ["s.add(x) / s.discard(x)", "set", "Oui", "None"],
        ["s | t / s & t", "set", "Non", "nouvel ensemble"],
        ["t[i] = v", "tuple / str", "Impossible", "TypeError"],
        ["s.upper() / s.replace(a, b)", "str", "Non", "nouvelle chaîne"],
      ],
    },
    memoryNote: md`
**Schéma mémoire de \`f(l)\` avec \`x[1] = 3\` :**

\`\`\`
 appelant            fonction f
   l ──┐               x ──┐
       └──► [ 1 , 2 , 3 ] ◄┘        x[1] = 3   →   [ 1 , 3 , 3 ]   (vu par l aussi)
\`\`\`

**Avec \`x = 3\` :** le nom local \`x\` se détache de l'objet et pointe vers l'entier \`3\` ; \`l\` n'a pas bougé.

\`\`\`
   l ───► 4            x ───► 3
\`\`\`

**Pièges classiques (contrôle) :**
- \`m = l\` **n'est pas** une copie → \`m.append(0)\` modifie aussi \`l\`.
- \`l = l.sort()\` met \`None\` dans \`l\` (sort renvoie \`None\`).
- \`{}\` est un **dictionnaire** vide ; l'ensemble vide s'écrit \`set()\`.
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
