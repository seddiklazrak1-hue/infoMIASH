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
## Le schéma canonique

Presque tous les exercices de TD suivent le même plan :

> **créer \`res\` vide → parcourir l'entrée → mettre à jour \`res\` → retourner \`res\`**

\`\`\`python-run
def compter_occurrences(l):
    res = {}                         # 1) résultat vide
    for x in l:                      # 2) parcours
        res[x] = res.get(x, 0) + 1   # 3) mise à jour (valeur par défaut 0)
    return res                       # 4) renvoi

print(compter_occurrences([4, 1, 4, 2, 4, 3, 2]))   # {4: 3, 1: 1, 2: 2, 3: 1}
\`\`\`

## Tables de hachage : pourquoi c'est rapide

\`set\` et \`dict\` sont des **tables de hachage** : la position d'un élément est calculée à partir de \`hash(cle)\`.
Test d'appartenance \`x in s\`, lecture \`d[k]\`, ajout : **$O(1)$ en moyenne** (contre $O(n)$ pour \`x in liste\`).
Conséquence : les clés (et les éléments d'un set) doivent être **hachables** donc immuables (int, str, tuple…).

## Ensembles

\`\`\`python-run
e1 = {1, 2, 3, 8}
e2 = {3, 4, 5, 6}
print(e1 | e2)    # union
print(e1 & e2)    # intersection
print(e1 - e2)    # différence
print({x for x in e1 | e2 if x % 2 == 0})   # compréhension d'ensemble
print(type({}), type(set()))                # {} est un dict !
\`\`\`

## Dictionnaires imbriqués

\`\`\`python
produits = {
    "ordinateur1": {"prix": 1000, "note": 4.5},
    "tablette":    {"prix": 500,  "note": 4.2},
}
for nom, infos in produits.items():
    ratio = infos["note"] / infos["prix"]     # accès en deux temps
\`\`\`

Pour garder **le meilleur**, on mémorise la meilleure valeur rencontrée (\`float("-inf")\` au départ) **et** la clé correspondante.
Avec \`>\` strict, en cas d'égalité on garde le **premier** rencontré.

## Trier un dictionnaire

Un dictionnaire ne se trie pas directement : on trie une **liste** construite à partir de lui.

- \`liste.sort()\` trie **en place** et renvoie \`None\` ; \`sorted(it)\` renvoie une **nouvelle** liste.
- Une liste de **tuples** est triée sur le 1er élément, puis le 2e en cas d'égalité…
  D'où l'astuce du TD2 : construire des couples **(note, nom)** puis trier.
- Plus direct : \`sorted(notes, key=lambda nom: notes[nom], reverse=True)\` (le tri Python est **stable**).

\`\`\`python-run
notes = {"Alice": 15, "Bob": 12, "Charlie": 9, "Dan": 12}
couples = [(note, nom) for nom, note in notes.items()]
couples.sort()
print(couples)
print([nom for note, nom in couples])
print(sorted(notes, key=lambda nom: notes[nom], reverse=True))
\`\`\`
`,
    cheatSheetTable: {
      caption: "Complexités moyennes (n = taille de la structure)",
      headers: ["Opération", "list", "set / dict", "Remarque"],
      rows: [
        ["x in c", "O(n)", "O(1)", "raison n°1 d'utiliser un set"],
        ["ajout", "append O(1)", "add / d[k]=v O(1)", ""],
        ["suppression", "remove O(n)", "discard / pop O(1)", ""],
        ["d.get(k, defaut)", "—", "O(1)", "pas de KeyError"],
        ["union a | b", "—", "O(|a| + |b|)", "nouvel ensemble"],
        ["sorted(c)", "O(n log n)", "O(n log n)", "renvoie toujours une liste"],
        ["max(d.values())", "—", "O(n)", "ValueError si vide"],
        ["compter les occurrences", "O(n²) avec count", "O(n) avec dict", "schéma canonique"],
      ],
    },
    memoryNote: md`
**Table de hachage (schéma simplifié)** — \`d = {"Bob": 12, "Alice": 15}\` :

\`\`\`
 hash("Bob")   % 8 = 3  ──►  case 3 : ("Bob", 12)
 hash("Alice") % 8 = 6  ──►  case 6 : ("Alice", 15)
 d["Alice"] : on recalcule le hash → case 6 → réponse immédiate, sans parcourir.
\`\`\`

**Pièges classiques :**
- \`d[k] += 1\` sur une clé absente → \`KeyError\` : utiliser \`d.get(k, 0) + 1\`.
- \`{}\` est un dict vide ; l'ensemble vide est \`set()\`.
- \`max(d.values())\` sur un dict vide → \`ValueError\`.
- Ne pas **ajouter/supprimer** de clés pendant qu'on parcourt un dict (RuntimeError) — modifier les valeurs est permis.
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
        question: md`Que renvoie \`filtrer_paires(set(), set())\` si la fonction fait \`return {x for x in e1 | e2 if x % 2 == 0}\` ?`,
        options: ["{}", "set()", "None", "Erreur"],
        correctIndex: 1,
        explanation: md`L'union est vide, donc la compréhension produit un **ensemble** vide, qui s'affiche \`set()\` (\`{}\` serait un dict).`,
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
