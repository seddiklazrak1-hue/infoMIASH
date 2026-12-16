import type { Module } from "../../lib/types.ts";
import { H, md, T } from "../md.ts";

const mod: Module = {
  id: "py-ensembles-dicts",
  language: "python",
  chapterNumber: 2,
  title: "Ensembles (set) & dictionnaires (dict)",
  tagline: "TD2, TD3 Ex. 2, TD5 Ex. 2, TD6 : occurrences, dictionnaires imbriqués, tri via des couples (valeur, clé).",
  lesson: {
    summaryMarkdown: md`
Ce chapitre couvre tout ce dont vous avez besoin pour les six exercices de l'arène : **créer et lire un dictionnaire**, le **parcourir**,
**compter** avec \`get\`, **chercher un maximum** (et la clé qui va avec), manipuler des **dictionnaires imbriqués**, des **ensembles**,
puis **trier** à partir d'un dictionnaire. Chaque section se termine par les exercices qui la mettent en pratique.

## 1. Le dictionnaire : des paires clé → valeur

Un \`dict\` associe à chaque **clé** une **valeur**. On y accède par la clé, jamais par une position.

\`\`\`python-run
notes = {"Alice": 15, "Bob": 12}     # création avec deux paires
vide = {}                            # dictionnaire vide

print(notes["Alice"])                # lecture : 15
notes["Charlie"] = 9                 # la clé n'existe pas → AJOUT
notes["Bob"] = 13                    # la clé existe → MODIFICATION
print(notes, len(notes))             # 3 paires

print("Bob" in notes)                # test sur les CLÉS : True
print(15 in notes)                   # 15 est une valeur, pas une clé : False
# notes["Dan"]                       # KeyError : la clé n'existe pas
\`\`\`

| Écriture | Si la clé existe | Si la clé est absente |
|---|---|---|
| \`d[k]\` | renvoie la valeur | **\`KeyError\`** |
| \`d[k] = v\` | remplace la valeur | ajoute la paire |
| \`k in d\` | \`True\` | \`False\` |
| \`d.get(k, defaut)\` | renvoie la valeur | renvoie \`defaut\` (sans erreur) |

Une clé apparaît **une seule fois**. Elle doit être **immuable** (\`int\`, \`str\`, \`tuple\`…) ; une valeur peut être n'importe quoi, y compris un autre dictionnaire.

## 2. Parcourir un dictionnaire

Trois façons, selon ce dont on a besoin dans la boucle :

\`\`\`python-run
notes = {"Alice": 15, "Bob": 12, "Charlie": 9}

for nom in notes:                    # les clés (équivaut à notes.keys())
    print(nom, end=" ")
print()

for note in notes.values():          # les valeurs seulement
    print(note, end=" ")
print()

for nom, note in notes.items():      # les couples (clé, valeur), déballés
    print(f"{nom} a {note}")
\`\`\`

Les paires sont parcourues dans **l'ordre d'insertion**. \`.items()\` est le plus utilisé : on a la clé **et** la valeur sans refaire \`notes[nom]\`.

## 3. Compter avec \`get\` : le schéma canonique

Presque tous les exercices de TD suivent le même plan :

> **créer \`res\` vide → parcourir l'entrée → mettre à jour \`res\` → retourner \`res\`**

Pour compter, la mise à jour est \`res[x] = res.get(x, 0) + 1\` : si \`x\` n'a jamais été vu, \`get\` renvoie \`0\`, sinon le compteur actuel.

\`\`\`python-run
def compter_occurrences(l):
    res = {}                         # 1) résultat vide
    for x in l:                      # 2) parcours
        res[x] = res.get(x, 0) + 1   # 3) mise à jour (0 si x est nouveau)
    return res                       # 4) renvoi

print(compter_occurrences([4, 1, 4, 2, 4, 3, 2]))   # {4: 3, 1: 1, 2: 2, 3: 1}
print(compter_occurrences("Hello"))                 # une chaîne se parcourt aussi
\`\`\`

**Pourquoi pas \`l.count(x)\` ?** \`count\` reparcourt toute la liste : appelé pour chaque élément, cela fait $n \times n$ opérations ($O(n^2)$).
Le schéma ci-dessus fait **un seul parcours** et chaque accès au dictionnaire coûte $O(1)$ en moyenne : $O(n)$ au total.

**Le même schéma s'applique aux valeurs d'un dictionnaire.** Pour savoir « combien d'étudiants ont 2 absences », on compte les **valeurs** du dictionnaire des absences :

\`\`\`python-run
absences = {"Bob": 3, "Alice": 2, "Chloé": 2}
repartition = {}
for nb in absences.values():
    repartition[nb] = repartition.get(nb, 0) + 1
print(repartition)        # {3: 1, 2: 2} : un étudiant à 3 absences, deux à 2
\`\`\`

> **À pratiquer →** [Dictionnaire des occurrences](exo:compter-occurrences) · [Statistiques et tri des absences](exo:statistiques-absences) (questions 1 et 2)

## 4. Chercher le maximum… et la clé qui va avec

\`max(d.values())\` donne la plus grande **valeur**, mais pas la clé, et lève \`ValueError\` sur un dictionnaire vide.
Pour garder **la clé**, on écrit la boucle soi-même en mémorisant deux choses : la meilleure valeur vue **et** sa clé.

\`\`\`python-run
def meilleur(d):
    meilleure_cle = None
    meilleure_val = float("-inf")    # plus petit que n'importe quel nombre
    for cle, val in d.items():
        if val > meilleure_val:      # > strict : en cas d'égalité on garde le PREMIER
            meilleure_val = val
            meilleure_cle = cle
    return meilleure_cle

print(meilleur({"a": 3, "b": 7, "c": 7}))   # 'b'
print(meilleur({}))                          # None (aucun tour de boucle)
\`\`\`

- **Initialisation** : \`float("-inf")\` (ou \`None\` + test \`m is None or v > m\`). Initialiser à \`0\` est un piège : si toutes les valeurs valent 0 ou sont négatives, on ne trouve rien.
- **Tous les ex aequo** : on garde une **liste**. Une valeur **strictement meilleure** la **remplace** (\`meilleurs = [cle]\`), une **égalité** l'**allonge** (\`meilleurs.append(cle)\`).
- **Toutes les clés ayant une valeur donnée** : on parcourt \`items()\` et on garde les clés dont la valeur est égale à la cible (dans un ensemble, voir section 6).

> **À pratiquer →** [Meilleur rapport qualité/prix](exo:meilleur-produit) · [Caractères les plus fréquents](exo:plus-frequent) (\`maxival\`, \`cles\`)

## 5. Dictionnaires imbriqués

Une valeur peut elle-même être un dictionnaire. On accède alors **en deux temps** : d'abord le produit, puis le champ.

\`\`\`python-run
produits = {
    "ordinateur1": {"prix": 1000, "note": 4.5},
    "tablette":    {"prix": 500,  "note": 4.2},
}
print(produits["tablette"]["prix"])          # 500

for nom, infos in produits.items():          # infos est le dictionnaire interne
    ratio = infos["note"] / infos["prix"]
    print(f"{nom:<12} ratio = {ratio:.4f}")
\`\`\`

Combiné à la section 4, c'est exactement l'exercice du meilleur produit : calculer le ratio de chaque produit et garder le nom du meilleur.

> **À pratiquer →** [Meilleur rapport qualité/prix](exo:meilleur-produit)

## 6. Les ensembles (\`set\`)

Un ensemble est une collection **sans doublon** et **sans ordre**. Comme les clés d'un dictionnaire, ses éléments doivent être immuables, et \`x in e\` coûte $O(1)$.

\`\`\`python-run
e = {1, 2, 3, 2}          # le doublon disparaît
print(e, len(e))          # {1, 2, 3} 3

vide = set()              # ATTENTION : {} est un dictionnaire vide !
print(type({}), type(vide))

vide.add(8)               # ajout (sans effet si déjà présent)
vide.add(8)
print(vide)               # {8}

e1 = {1, 2, 3, 8}
e2 = {3, 4, 5, 6}
print(e1 | e2)            # union : les éléments de e1 OU de e2 → nouvel ensemble
print(e1, e2)             # e1 et e2 ne sont pas modifiés
\`\`\`

Pour **construire un ensemble résultat**, on applique le schéma canonique avec \`res = set()\` et \`res.add(x)\` :

\`\`\`python-run
def cles(d, v):
    res = set()
    for k, val in d.items():
        if val == v:
            res.add(k)
    return res

print(cles({"a": 2, "b": 1, "c": 2}, 2))     # {'a', 'c'} (ordre d'affichage quelconque)
\`\`\`

> **À pratiquer →** [Fusion d'ensembles avec filtrage](exo:filtrer-paires) · [Caractères les plus fréquents](exo:plus-frequent) (\`cles\`)

## 7. Trier à partir d'un dictionnaire

Un dictionnaire ne se trie pas : on trie une **liste** construite à partir de lui.

**\`sort\` ou \`sorted\` ?** \`liste.sort()\` trie **en place** et renvoie \`None\` ; \`sorted(x)\` renvoie une **nouvelle liste** et accepte n'importe quel itérable (y compris un dictionnaire : on obtient ses clés triées).

**Trier des couples.** Python compare deux tuples **élément par élément** : d'abord le 1er, puis le 2e en cas d'égalité. D'où l'astuce du TD2 :
construire des couples **(note, nom)** — la note en premier, puisque c'est elle qui décide — puis trier, puis ne garder que les noms.

\`\`\`python-run
notes = {"Alice": 15, "Bob": 12, "Charlie": 9, "Dan": 12}

couples = []
for nom, note in notes.items():
    couples.append((note, nom))       # (note, nom) : on trie d'abord sur la note
couples.sort()
print(couples)                        # Bob avant Dan : départage par le nom

noms = []
for note, nom in couples:
    noms.append(nom)
print(noms)                           # de la plus basse à la plus haute note
\`\`\`

**Ordre décroissant, mais noms dans l'ordre alphabétique en cas d'égalité ?** \`reverse=True\` inverserait **aussi** l'ordre des noms.
L'astuce : trier des couples **(-valeur, nom)** dans l'ordre croissant. Les plus grandes valeurs passent devant, et à valeur égale les noms restent alphabétiques.

\`\`\`python-run
absences = {"Zoé": 2, "Bob": 3, "Ana": 2}
couples = [(-nb, nom) for nom, nb in absences.items()]
couples.sort()
print(couples)                        # [(-3, 'Bob'), (-2, 'Ana'), (-2, 'Zoé')]
print([nom for _, nom in couples])    # ['Bob', 'Ana', 'Zoé']
\`\`\`

**Trier avec \`key\`.** Plutôt que de construire des couples, on peut dire à \`sort\` **sur quoi** comparer, avec une petite fonction anonyme \`lambda\` :
\`lambda nom: notes[nom]\` est une fonction qui, à un nom, associe sa note.

\`\`\`python-run
notes = {"Alice": 15, "Bob": 12, "Charlie": 9}
noms = list(notes.keys())
noms.sort(key=lambda nom: notes[nom], reverse=True)   # compare les notes, pas les noms
print(noms)                                            # ['Alice', 'Bob', 'Charlie']
\`\`\`

> **À pratiquer →** [Trier les élèves selon leurs notes](exo:trier-notes) · [Statistiques et tri des absences](exo:statistiques-absences) (question 3)

## 8. Décomposer en petites fonctions testables (TD5)

Face à un problème comme « l'ensemble des caractères les plus fréquents », on écrit **une fonction par étape**, que l'on teste séparément,
puis une dernière fonction qui les **enchaîne** :

\`\`\`
plusfrequent(s)  =  cles( d , maxival(d) )   avec   d = diccocc(s)
                         │         │                     └─ section 3 : compter
                         │         └─ section 4 : valeur maximale (None si vide)
                         └─ section 6 : ensemble des clés ayant cette valeur
\`\`\`

Même idée dans le registre d'absences : \`repartition_absences\` et \`tri\` **réutilisent** \`compte_absences\` au lieu de recompter.
Avant d'assembler, pensez au **cas vide** : que renvoie chaque brique pour \`""\` ou \`{}\` ?

> **À pratiquer →** [Caractères les plus fréquents](exo:plus-frequent) · [Statistiques et tri des absences](exo:statistiques-absences)
`,
    cheatSheetTable: {
      caption: "Dictionnaires et ensembles — ce que demandent les exercices",
      headers: ["Écriture", "Rôle", "Coût moyen"],
      rows: [
        ["d = {} / d = {\"a\": 1}", "dictionnaire vide / avec une paire", "—"],
        ["d[k] / d[k] = v", "lire (KeyError si absente) / ajouter ou modifier", "O(1)"],
        ["k in d", "la clé k existe-t-elle ?", "O(1)"],
        ["d.get(k, 0)", "valeur de k, ou 0 si absente", "O(1)"],
        ["d[x] = d.get(x, 0) + 1", "compter une occurrence de x", "O(1)"],
        ["for k, v in d.items():", "parcourir clés et valeurs", "O(n)"],
        ["d.keys() / d.values()", "les clés / les valeurs", "—"],
        ["max(d.values())", "plus grande valeur (ValueError si vide)", "O(n)"],
        ["float(\"-inf\")", "valeur initiale d'une recherche de maximum", "—"],
        ["e = set() / e.add(x)", "ensemble vide / ajout", "O(1)"],
        ["e1 | e2", "union (nouvel ensemble)", "O(|e1| + |e2|)"],
        ["l.sort() / sorted(l)", "tri en place (renvoie None) / nouvelle liste", "O(n log n)"],
        ["[(v, k) for k, v in d.items()]", "couples à trier selon la valeur", "O(n)"],
        ["l.sort(key=lambda k: d[k], reverse=True)", "trier des clés selon leur valeur, décroissant", "O(n log n)"],
      ],
    },
    memoryNote: md`
**Pourquoi \`d[k]\` et \`x in e\` sont en $O(1)$ : la table de hachage.** \`d = {"Bob": 12, "Alice": 15}\` :

\`\`\`
 hash("Bob")   % 8 = 3  ──►  case 3 : ("Bob", 12)
 hash("Alice") % 8 = 6  ──►  case 6 : ("Alice", 15)
 d["Alice"] : on recalcule le hash → case 6 → réponse immédiate, sans parcourir.
\`\`\`

C'est pour cela que les clés doivent être **immuables** : si une clé changeait, son hash changerait et on ne la retrouverait plus.
Et c'est ce qui rend le comptage en $O(n)$ possible, là où \`x in liste\` ou \`liste.count(x)\` coûtent $O(n)$ **à chaque fois**.

**Pièges classiques :**
- \`d[k] += 1\` sur une clé absente → \`KeyError\` : écrire \`d[k] = d.get(k, 0) + 1\`.
- \`{}\` est un dictionnaire vide ; l'ensemble vide s'écrit \`set()\` (et s'affiche \`set()\`).
- \`max(d.values())\` sur un dictionnaire vide → \`ValueError\` : tester \`len(d) == 0\` avant.
- Initialiser un maximum à \`0\` au lieu de \`float("-inf")\` : faux dès que toutes les valeurs sont \`<= 0\`.
- \`l = l.sort()\` met \`None\` dans \`l\`.
- \`reverse=True\` inverse **aussi** l'ordre des ex aequo : pour « décroissant puis alphabétique », trier \`(-valeur, nom)\`.
- L'ordre d'affichage d'un \`set\` n'est pas garanti : ne jamais en dépendre.
`,
    interactiveExampleCode: md`
def meilleur_produit(produits):
    meilleur_nom = None
    meilleur_ratio = float("-inf")
    for nom, infos in produits.items():
        ratio = infos["note"] / infos["prix"]
        print(f"{nom:<12} ratio = {ratio:.4f}")
        if ratio > meilleur_ratio:
            meilleur_ratio = ratio
            meilleur_nom = nom
    return meilleur_nom

produits = {
    "ordinateur1": {"prix": 1000, "note": 4.5},
    "tablette": {"prix": 500, "note": 4.2},
    "ordinateur2": {"prix": 800, "note": 4.8},
}
print("→", meilleur_produit(produits))
`,
    quickQuiz: [
      {
        question: md`Que vaut \`d\` après ce code ?
\`\`\`python
d = {}
for x in [2, 5, 2, 7, 5]:
    d[x] = d.get(x, 0) + 1
\`\`\``,
        options: ["{2: 1, 5: 1, 7: 1}", "{2: 2, 5: 2, 7: 1}", "{0: 5}", "KeyError"],
        correctIndex: 1,
        explanation: md`\`get(x, 0)\` renvoie 0 pour une clé absente : 2 et 5 apparaissent deux fois, 7 une fois. Complexité $O(n)$.`,
      },
      {
        question: md`On cherche le produit de meilleur ratio avec \`meilleur_ratio = 0\` au départ. Que renvoie la fonction si **toutes les notes valent 0** ?`,
        options: ["Le premier produit", "Le dernier produit", "None", "ZeroDivisionError"],
        correctIndex: 2,
        explanation: md`Tous les ratios valent 0 et \`0 > 0\` est faux : la condition n'est jamais vraie, \`meilleur_nom\` reste \`None\`. D'où l'initialisation à \`float("-inf")\`.`,
      },
      {
        question: md`\`couples = [(12, "Bob"), (9, "Charlie"), (12, "Alice")]\` puis \`couples.sort()\`. Résultat ?`,
        options: [
          "[(9, 'Charlie'), (12, 'Bob'), (12, 'Alice')]",
          "[(9, 'Charlie'), (12, 'Alice'), (12, 'Bob')]",
          "[(12, 'Alice'), (12, 'Bob'), (9, 'Charlie')]",
          "None",
        ],
        correctIndex: 1,
        explanation: md`Les tuples sont comparés élément par élément : d'abord la note, puis le nom en cas d'égalité ("Alice" < "Bob").`,
      },
    ],
  },
  exercises: [
    {
      id: "compter-occurrences",
      title: "Dictionnaire des occurrences",
      difficulty: "Facile",
      isPaperModeAvailable: true,
      tags: ["dict", "get", "TD3"],
      descriptionMarkdown: md`
TD3, exercice 2. Écrire \`compter_occurrences(l)\` qui prend une liste d'entiers et renvoie le **dictionnaire des occurrences** :
les clés sont les entiers qui apparaissent dans la liste, les valeurs leur nombre de répétitions.

\`\`\`python
compter_occurrences([4, 1, 4, 2, 4, 3, 2])   # {4: 3, 1: 1, 2: 2, 3: 1}
\`\`\`
`,
      constraints: ["Complexité $O(n)$ : interdit d'appeler `l.count(x)` dans la boucle ($O(n^2)$).", "Cas vide : `[]` donne `{}`."],
      hints: ["Schéma : `res = {}` → `for x in l` → mise à jour → `return res`.", "`res[x] = res.get(x, 0) + 1`"],
      starterCode: md`
def compter_occurrences(l):
    pass
`,
      solutionCode: md`
def compter_occurrences(l):
    res = {}
    for x in l:
        res[x] = res.get(x, 0) + 1
    return res
`,
      testCases: [
        T("compter_occurrences([4, 1, 4, 2, 4, 3, 2])", "{4: 3, 1: 1, 2: 2, 3: 1}"),
        T("compter_occurrences([2, 5, 2, 7, 5])", "{2: 2, 5: 2, 7: 1}"),
        H("compter_occurrences([])", "{}"),
        H("compter_occurrences([-1, -1, 0])", "{-1: 2, 0: 1}"),
        H("compter_occurrences(list(range(2000)) * 2)[1999]", "2", "grande liste (4000 éléments)"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`Appliquez **à la main** la fonction sur \`l = [2, 5, 2, 7, 5]\` (question 2 du TD3).`,
          code: md`
def compter_occurrences(l):
    res = {}
    for x in l:
        res[x] = res.get(x, 0) + 1
    return res
`,
          questions: [
            { question: "Contenu de `res` après le 3e tour de boucle ?", answer: "{2: 2, 5: 1}" },
            { question: "Résultat final ?", answer: "{2: 2, 5: 2, 7: 1}" },
            { question: "Complexité temporelle en fonction de n ?", answer: "O(n)" },
          ],
          steps: [
            { explanation: "Tour 1, `x = 2` : clé absente, `get` renvoie 0.", memory: "res = {2: 1}" },
            { explanation: "Tour 2, `x = 5`.", memory: "res = {2: 1, 5: 1}" },
            { explanation: "Tour 3, `x = 2` : `get` renvoie 1.", memory: "res = {2: 2, 5: 1}" },
            { explanation: "Tours 4 et 5 : `x = 7` puis `x = 5`.", memory: "res = {2: 2, 5: 2, 7: 1}" },
            { explanation: "Chaque tour fait un accès/mise à jour de dictionnaire en $O(1)$ moyen : $n$ tours → $O(n)$. Mémoire $O(k)$, $k$ = nombre de valeurs distinctes." },
          ],
        },
      ],
    },
    {
      id: "meilleur-produit",
      title: "Meilleur rapport qualité/prix (dict imbriqué)",
      difficulty: "Moyen",
      isPaperModeAvailable: true,
      tags: ["dict imbriqué", "maximum", "TD2"],
      descriptionMarkdown: md`
TD2, exercice 1. Chaque produit possède un nom unique, un prix et une note :

\`\`\`python
produits = {
    "ordinateur1": {"prix": 1000, "note": 4.5},
    "tablette":    {"prix": 500,  "note": 4.2},
    "ordinateur2": {"prix": 800,  "note": 4.8},
}
\`\`\`

1. \`meilleur_produit(produits)\` renvoie le nom du produit de ratio **note/prix maximal** (\`"tablette"\` ici), ou \`None\` si le dictionnaire est vide. En cas d'égalité, on garde le **premier** rencontré.
2. \`meilleur_produit_tous(produits)\` renvoie la **liste** de tous les produits ex aequo au meilleur ratio (\`[]\` si vide).
`,
      constraints: ["Un seul parcours : $O(n)$.", "Les prix sont strictement positifs."],
      hints: [
        "Initialiser `meilleur_ratio = float(\"-inf\")` et `meilleur_nom = None`.",
        "Pour la version « tous » : un ratio **strictement meilleur** remplace la liste (`meilleurs = [nom]`) ; une **égalité** ajoute (`append`).",
      ],
      starterCode: md`
def meilleur_produit(produits):
    pass


def meilleur_produit_tous(produits):
    pass
`,
      solutionCode: md`
def meilleur_produit(produits):
    meilleur_nom = None
    meilleur_ratio = float("-inf")
    for nom, infos in produits.items():
        ratio = infos["note"] / infos["prix"]
        if ratio > meilleur_ratio:
            meilleur_ratio = ratio
            meilleur_nom = nom
    return meilleur_nom


def meilleur_produit_tous(produits):
    meilleur_ratio = float("-inf")
    meilleurs = []
    for nom, infos in produits.items():
        ratio = infos["note"] / infos["prix"]
        if ratio > meilleur_ratio:
            meilleur_ratio = ratio
            meilleurs = [nom]
        elif ratio == meilleur_ratio:
            meilleurs.append(nom)
    return meilleurs
`,
      testCases: [
        T('meilleur_produit({"ordinateur1": {"prix": 1000, "note": 4.5}, "tablette": {"prix": 500, "note": 4.2}, "ordinateur2": {"prix": 800, "note": 4.8}})', '"tablette"', false, "meilleur_produit(produits)  # produits du sujet"),
        T('meilleur_produit_tous({"A": {"prix": 10, "note": 5}, "B": {"prix": 8, "note": 4}})', '["A", "B"]'),
        H("meilleur_produit({})", "None"),
        H("meilleur_produit_tous({})", "[]"),
        H('meilleur_produit({"A": {"prix": 10, "note": 5}, "B": {"prix": 8, "note": 4}})', '"A"', "égalité : on garde le premier"),
        H('meilleur_produit({"x": {"prix": 3, "note": 0}})', '"x"', "ratio nul (attention à l'initialisation)"),
        H('meilleur_produit_tous({"a": {"prix": 2, "note": 1}, "b": {"prix": 1, "note": 1}, "c": {"prix": 4, "note": 4}})', '["b", "c"]'),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`Sur le dictionnaire du sujet, calculez les ratios (arrondis à 4 décimales) et le résultat.`,
          code: md`
produits = {
    "ordinateur1": {"prix": 1000, "note": 4.5},
    "tablette": {"prix": 500, "note": 4.2},
    "ordinateur2": {"prix": 800, "note": 4.8},
}
print(meilleur_produit(produits))
`,
          questions: [
            { question: "Ratio de \"tablette\" ?", answer: "0.0084", accepted: ["0,0084"] },
            { question: "Ratio de \"ordinateur2\" ?", answer: "0.006", accepted: ["0,006", "0.0060"] },
            { question: "Que se passe-t-il si on initialise `meilleur_ratio = 0` et que toutes les notes valent 0 ?", answer: "None", accepted: ["renvoie None", "la fonction renvoie None"] },
          ],
          steps: [
            { explanation: "ordinateur1 : 4.5 / 1000 = 0.0045 > -inf → meilleur.", memory: "meilleur_ratio = 0.0045   meilleur_nom = 'ordinateur1'" },
            { explanation: "tablette : 4.2 / 500 = 0.0084 > 0.0045 → nouveau meilleur.", memory: "meilleur_ratio = 0.0084   meilleur_nom = 'tablette'" },
            { explanation: "ordinateur2 : 4.8 / 800 = 0.006 < 0.0084 → rien. Résultat `\"tablette\"`." },
            { explanation: "Avec une initialisation à 0 et des ratios nuls, `0 > 0` est faux à chaque tour : `meilleur_nom` reste `None`. D'où `float(\"-inf\")`." },
          ],
        },
      ],
    },
    {
      id: "filtrer-paires",
      title: "Fusion d'ensembles avec filtrage",
      difficulty: "Facile",
      isPaperModeAvailable: false,
      tags: ["set", "union", "TD2"],
      descriptionMarkdown: md`
TD2, exercice 2. Écrire \`filtrer_paires(ensemble1, ensemble2)\` qui renvoie un ensemble contenant **uniquement les nombres pairs de l'union** des deux ensembles.

\`\`\`python
filtrer_paires({1, 2, 3, 8}, {3, 4, 5, 6})   # {2, 4, 6, 8}
\`\`\`
`,
      constraints: ["Complexité $O(|E_1| + |E_2|)$ en moyenne.", "Les ensembles d'entrée ne sont pas modifiés."],
      hints: ["`ensemble1 | ensemble2` construit l'union.", "Schéma : `resultat = set()`, parcourir l'union, `add` si `nombre % 2 == 0`."],
      starterCode: md`
def filtrer_paires(ensemble1, ensemble2):
    pass
`,
      solutionCode: md`
def filtrer_paires(ensemble1, ensemble2):
    resultat = set()
    for nombre in ensemble1 | ensemble2:
        if nombre % 2 == 0:
            resultat.add(nombre)
    return resultat
`,
      testCases: [
        T("filtrer_paires({1, 2, 3, 8}, {3, 4, 5, 6})", "{2, 4, 6, 8}"),
        T("filtrer_paires({1, 3}, {5})", "set()"),
        H("filtrer_paires(set(), set())", "set()"),
        H("filtrer_paires({-2, 0}, {0, 7})", "{-2, 0}"),
        H("(lambda a: (filtrer_paires(a, {4}), a)[1])({1, 2})", "{1, 2}", "ensemble1 n'est pas modifié"),
      ],
    },
    {
      id: "trier-notes",
      title: "Trier les élèves selon leurs notes",
      difficulty: "Moyen",
      isPaperModeAvailable: true,
      tags: ["tri", "tuples", "key", "TD2"],
      descriptionMarkdown: md`
TD2, exercice 3. Les noms sont les clés d'un dictionnaire, les notes les valeurs.

1. \`trier_notes(notes)\` renvoie la liste des noms **de la plus basse à la plus haute note**, en construisant une liste intermédiaire de couples \`(note, nom)\` puis en appelant \`sort()\` **sans \`key\`**. (À note égale, l'ordre alphabétique des noms départage naturellement.)
2. \`trier_notes_decroissant(notes)\` renvoie le classement du meilleur au moins bon, cette fois avec \`key\` et \`reverse=True\`.

\`\`\`python
notes = {"Alice": 15, "Bob": 12, "Charlie": 9}
trier_notes(notes)              # ["Charlie", "Bob", "Alice"]
trier_notes_decroissant(notes)  # ["Alice", "Bob", "Charlie"]
\`\`\`
`,
      constraints: ["$O(n \\log n)$.", "`trier_notes` ne doit pas utiliser `key`."],
      hints: [
        "`couples = [(note, nom) for nom, note in notes.items()]`",
        "Après `couples.sort()`, extraire les noms : `[nom for note, nom in couples]`.",
        "`noms = list(notes.keys())` puis `noms.sort(key=lambda nom: notes[nom], reverse=True)`.",
      ],
      starterCode: md`
def trier_notes(notes):
    pass


def trier_notes_decroissant(notes):
    pass
`,
      solutionCode: md`
def trier_notes(notes):
    couples = []
    for nom, note in notes.items():
        couples.append((note, nom))
    couples.sort()
    resultat = []
    for note, nom in couples:
        resultat.append(nom)
    return resultat


def trier_notes_decroissant(notes):
    noms = list(notes.keys())
    noms.sort(key=lambda nom: notes[nom], reverse=True)
    return noms
`,
      testCases: [
        T('trier_notes({"Alice": 15, "Bob": 12, "Charlie": 9})', '["Charlie", "Bob", "Alice"]'),
        T('trier_notes_decroissant({"Alice": 15, "Bob": 12, "Charlie": 9})', '["Alice", "Bob", "Charlie"]'),
        H('trier_notes({"Zoé": 12, "Bob": 12, "Ana": 18})', '["Bob", "Zoé", "Ana"]', "égalité de notes : départage par le nom"),
        H("trier_notes({})", "[]"),
        H('trier_notes_decroissant({"Ana": 10})', '["Ana"]'),
        H('(lambda n: (trier_notes(n), n)[1])({"B": 2, "A": 1})', '{"B": 2, "A": 1}', "notes n'est pas modifié"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`TD2 — rappel \`sort\` vs \`sorted\`. Prédisez les affichages.`,
          code: md`
nombres = [5, 2, 9]
r = nombres.sort()
print(nombres, r)
nombres = [5, 2, 9]
nouvelle = sorted(nombres)
print(nombres, nouvelle)
`,
          questions: [
            { question: "1er affichage ?", answer: "[2, 5, 9] None" },
            { question: "2e affichage ?", answer: "[5, 2, 9] [2, 5, 9]" },
          ],
          steps: [
            { explanation: "`list.sort()` modifie la liste **en place** et renvoie `None`.", memory: "nombres ───► [2, 5, 9]\nr ───► None" },
            { explanation: "`sorted()` renvoie une **nouvelle** liste sans toucher l'originale.", memory: "nombres ───► [5, 2, 9]\nnouvelle ───► [2, 5, 9]" },
          ],
        },
      ],
    },
    {
      id: "plus-frequent",
      title: "Caractères les plus fréquents (décomposer pour tester)",
      difficulty: "Type Annale",
      isPaperModeAvailable: false,
      tags: ["dict", "set", "décomposition", "TD5"],
      descriptionMarkdown: md`
TD5, exercice 2. On veut l'**ensemble des caractères les plus fréquents** d'une chaîne. On découpe en sous-fonctions testables séparément :

1. \`diccocc(s)\` : dictionnaire des occurrences des caractères de \`s\` ;
2. \`maxival(d)\` : valeur maximale parmi les valeurs de \`d\` (\`None\` si \`d\` est vide) ;
3. \`cles(d, v)\` : **ensemble** des clés de \`d\` dont la valeur associée est \`v\` ;
4. \`plusfrequent(s)\` : réutilise les trois fonctions précédentes.

\`\`\`python
plusfrequent("Hello a tous")            # {'l', 'o', ' '}
plusfrequent("Bonjour a toi mon ami")   # {'o', ' '}
\`\`\`
`,
      constraints: ["Complexité totale $O(n)$.", "Chaîne vide : `plusfrequent(\"\")` renvoie `set()`.", "Majuscules et minuscules sont des caractères différents."],
      hints: [
        "`diccocc` est exactement `compter_occurrences` appliqué à une chaîne (on peut itérer sur une str).",
        "`maxival` : tester `if len(d) == 0: return None` avant `max(d.values())`.",
        "`plusfrequent(s)` : `d = diccocc(s)` puis `return cles(d, maxival(d))` — vérifiez que ça marche aussi pour la chaîne vide.",
      ],
      starterCode: md`
def diccocc(s):
    pass


def maxival(d):
    pass


def cles(d, v):
    pass


def plusfrequent(s):
    pass
`,
      solutionCode: md`
def diccocc(s):
    d = {}
    for c in s:
        d[c] = d.get(c, 0) + 1
    return d


def maxival(d):
    if len(d) == 0:
        return None
    m = None
    for v in d.values():
        if m is None or v > m:
            m = v
    return m


def cles(d, v):
    res = set()
    for k, val in d.items():
        if val == v:
            res.add(k)
    return res


def plusfrequent(s):
    d = diccocc(s)
    return cles(d, maxival(d))
`,
      testCases: [
        T('plusfrequent("Hello a tous")', "{'l', 'o', ' '}"),
        T('plusfrequent("Bonjour a toi mon ami")', "{'o', ' '}"),
        T('diccocc("aab")', "{'a': 2, 'b': 1}"),
        H("maxival({})", "None"),
        H('cles({"a": 2, "b": 1, "c": 2}, 2)', "{'a', 'c'}"),
        H('plusfrequent("")', "set()"),
        H('plusfrequent("x")', "{'x'}"),
        H('plusfrequent("éèé, !!")', "{'é', '!'}", "accents et ponctuation"),
        H('plusfrequent("Aa")', "{'A', 'a'}"),
      ],
    },
    {
      id: "statistiques-absences",
      title: "Statistiques et tri des absences",
      difficulty: "Moyen",
      isPaperModeAvailable: false,
      tags: ["dict", "tri", "TD6"],
      descriptionMarkdown: md`
TD6, parties 2.4 et 2.5. Un registre est une liste où un nom apparaît une fois par absence.

1. \`compte_absences(registre)\` → dictionnaire \`{nom: nombre d'absences}\`.
2. \`repartition_absences(registre)\` → dictionnaire \`{nombre d'absences: nombre d'étudiants absents ce nombre de fois}\`.
3. \`tri(registre)\` → liste des étudiants triée par nombre **décroissant** d'absences (à égalité : ordre alphabétique).

\`\`\`python
registre = ["Bob", "Alice", "Bob", "Chloé", "Bob", "Alice"]
compte_absences(registre)       # {"Bob": 3, "Alice": 2, "Chloé": 1}
repartition_absences(registre)  # {3: 1, 2: 1, 1: 1}
tri(registre)                   # ["Bob", "Alice", "Chloé"]
\`\`\`
`,
      constraints: ["`compte_absences` en $O(n)$ (pas de `count` dans une boucle).", "Réutilisez `compte_absences` dans les deux autres fonctions."],
      hints: [
        "`d[nom] = d.get(nom, 0) + 1`",
        "Pour la répartition, on compte les **valeurs** du dictionnaire des absences.",
        "Trier des couples `(-nb, nom)` donne l'ordre décroissant des absences puis alphabétique.",
      ],
      starterCode: md`
def compte_absences(registre):
    pass


def repartition_absences(registre):
    pass


def tri(registre):
    pass
`,
      solutionCode: md`
def compte_absences(registre):
    d = {}
    for nom in registre:
        d[nom] = d.get(nom, 0) + 1
    return d


def repartition_absences(registre):
    rep = {}
    for nb in compte_absences(registre).values():
        rep[nb] = rep.get(nb, 0) + 1
    return rep


def tri(registre):
    couples = [(-nb, nom) for nom, nb in compte_absences(registre).items()]
    couples.sort()
    return [nom for _, nom in couples]
`,
      testCases: [
        T('compte_absences(["Bob", "Alice", "Bob", "Chloé", "Bob", "Alice"])', '{"Bob": 3, "Alice": 2, "Chloé": 1}'),
        T('repartition_absences(["Bob", "Alice", "Bob", "Chloé", "Bob", "Alice"])', "{3: 1, 2: 1, 1: 1}"),
        T('tri(["Bob", "Alice", "Bob", "Chloé", "Bob", "Alice"])', '["Bob", "Alice", "Chloé"]'),
        H("compte_absences([])", "{}"),
        H('repartition_absences(["A", "B", "C", "A"])', "{2: 1, 1: 2}"),
        H('tri(["Zoé", "Ana", "Zoé", "Ana", "Max"])', '["Ana", "Zoé", "Max"]', "égalité : ordre alphabétique"),
      ],
    },
  ],
};

export default mod;
