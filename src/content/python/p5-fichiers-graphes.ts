import type { Module } from "../../lib/types.ts";
import { H, md, T } from "../md.ts";

const DATA_TXT = `Le z43a, du TD4 : chaque mot est un morceau de texte entre espaces.
Notre texte contient des mots de cinq lettres comme livre table ordre
et aussi 12345 ou a,b,c! qui sont des mots au sens de split.
`;

const TITANIC = `pclass,survived,name,sex,age,fare
1,1,Martin Alice,female,29,211.34
1,1,Durand Henri,male,48,26.55
1,0,Bernard Paul,male,39,0
1,1,Petit Claire,female,53,51.48
1,0,Moreau Jean,male,60,25.93
2,1,Simon Lucie,female,12,39
2,0,Laurent Louis,male,34,13
2,1,Michel Emma,female,15,39
2,0,Lefebvre Marc,male,54,26
2,1,Leroy Jeanne,female,8,26.25
3,0,Roux Pierre,male,16,20.25
3,1,David Anna,female,16,7.65
3,0,Bertrand Luc,male,26,8.05
3,0,Morel Julie,female,40,9.48
3,1,Fournier Theo,male,0.83,9.35
3,0,Girard Rose,female,61,7.92
`;

const GRAPHE = "{1: {2, 3}, 2: {1, 4}, 3: {1}, 4: {2}}";

const mod: Module = {
  id: "py-fichiers-graphes",
  language: "python",
  chapterNumber: 5,
  title: "Chaînes, fichiers, graphes & pipeline d'analyse",
  tagline: "TD4 (chaînes, fichiers, Titanic), TD6 (pipeline de notes, export CSV) et feuille bonus graphes (TD2bis).",
  lesson: {
    summaryMarkdown: md`
Ce chapitre couvre le TD4 (chaînes, fichiers, CSV), le pipeline du TD6 et la feuille bonus sur les graphes (TD2bis).
Chaque section renvoie aux exercices qui l'utilisent.

## 1. Chaînes de caractères : lire, découper, recoller (TD4)

Une \`str\` est **immuable** : \`s[3] = 'a'\` lève \`TypeError\`. Toute « modification » construit une **nouvelle** chaîne.

**Indices et tranches.** \`s[i]\` est un caractère ; \`s[-1]\` le dernier. \`s[debut:fin:pas]\` : \`debut\` inclus, \`fin\` **exclue** ;
avec un pas négatif on lit à l'envers : \`s[-4:-6:-1]\` = \`s[-4] + s[-5]\`.

\`\`\`python-run
s = "Bonjour"
s += " tout le monde"                 # nouvelle chaîne, réaffectée à s
print(s[0], s[-1], s[0:3], s[-4:-6:-1])
print(s[0] + s[-4:-6:-1] + "b" + s[-1])   # la question « Bombe » du TD4

print(s.split())                      # découpe sur les espaces → liste de mots
for x in s.split()[2]:                # 3e mot, parcouru lettre par lettre
    print(x)

p = "{} patates coutent {} euros."
print(p.format(10, 2))                # les {} sont remplacés dans l'ordre
print(s.upper(), s.isnumeric())       # nouvelle chaîne en majuscules ; que des chiffres ?
\`\`\`

| Méthode | Résultat |
|---|---|
| \`s.split()\` / \`s.split(",")\` | liste des morceaux (espaces / virgules) |
| \`" ".join(liste)\` | recolle une **liste de chaînes** avec le séparateur |
| \`m.capitalize()\` | 1re lettre en majuscule, le reste en minuscules |
| \`s.strip()\` | retire espaces et \`\n\` aux deux bouts |
| \`len(s)\` | nombre de caractères |

**Découper / transformer / recoller** est le schéma de base : \`" ".join(m.capitalize() for m in s.split())\`.
Et pour compter des **mots**, on applique le comptage du chapitre 2 à \`s.split()\`.

> **À pratiquer →** [Majuscules et occurrences des mots](exo:chaines-majuscules-occurrences)

## 2. Un algorithme glouton sur les mots : couper en lignes

Le TD4 demande de découper un texte en lignes d'au plus 24 caractères **sans couper de mot**. Stratégie *gloutonne* :
on remplit la ligne courante mot après mot ; si le mot suivant ne tient plus, on **range** la ligne et on en commence une nouvelle.

\`\`\`python-run
largeur = 12
courante = ""
lignes = []
for mot in "le chat dort sur le canapé rouge".split():
    if courante and len(courante) + len(mot) + 1 > largeur:   # +1 pour l'espace
        lignes.append(courante)
        courante = ""
    courante += mot + " "
if courante:                       # ne pas oublier la dernière ligne
    lignes.append(courante)
print(lignes)
\`\`\`

Deux points délicats : le test \`courante and ...\` (une ligne vide accepte toujours le mot, même trop long) et la **dernière ligne** après la boucle.

> **À pratiquer →** [Découper un texte en lignes de 24 caractères](exo:decoupe-lignes)

## 3. Fichiers texte

\`\`\`python-run
with open("demo.txt", "w", encoding="utf-8") as f:   # "w" crée ou ÉCRASE
    f.write("un texte avec trois mots\n")            # write n'ajoute pas de \n tout seul
    f.write("et une seconde ligne")

with open("demo.txt", encoding="utf-8") as f:        # lecture (mode "r" par défaut)
    contenu = f.read()                               # tout le fichier en une chaîne
print(contenu.split())                               # "mot" = morceau entouré d'espaces
\`\`\`

- \`with\` **ferme le fichier** automatiquement à la sortie du bloc, même en cas d'erreur.
- \`"w"\` écrase, \`"a"\` ajoute à la fin. \`No such file or directory\` : le fichier n'est pas dans le **répertoire courant**.
- On découpe le travail en petites fonctions : **charger** (fichier → liste), **sélectionner** (liste → liste, testable sans fichier), **sauver** (liste → fichier).

> **À pratiquer →** [Fichiers : extraire les mots de 5 caractères](exo:fichiers-mots-5)

## 4. CSV « à la main »

La 1re ligne contient les **en-têtes** ; chaque ligne suivante devient un dictionnaire \`{colonne: valeur}\` grâce à \`zip\`, qui associe les éléments de deux listes deux à deux.

\`\`\`python-run
texte = "name,sex,age,survived\nAnna,female,29,1\nBen,male,40,0\n"
lignes = texte.strip().split("\n")
entetes = lignes[0].split(",")
print(list(zip(entetes, lignes[1].split(","))))
donnees = [dict(zip(entetes, l.split(","))) for l in lignes[1:]]
print(donnees[0])
print(int(donnees[0]["age"]) + 1)          # les valeurs sont des CHAÎNES : convertir
\`\`\`

**Grouper selon un critère.** Pour un taux de survie par classe, on tient **deux compteurs** par groupe (total et survivants), puis on divise.
Quand plusieurs fonctions ne diffèrent que par le critère de groupement, on passe ce critère **en paramètre**, sous forme de fonction :
\`lambda p: int(p["pclass"])\` ou \`lambda p: (classe_age(float(p["age"])), p["sex"])\` (un tuple peut servir de clé).

\`\`\`python-run
donnees = [{"pclass": "1", "survived": "1"}, {"pclass": "3", "survived": "0"}, {"pclass": "1", "survived": "0"}]
def taux(donnees, critere):
    total, vivants = {}, {}
    for p in donnees:
        k = critere(p)                          # la clé de groupe
        total[k] = total.get(k, 0) + 1
        vivants[k] = vivants.get(k, 0) + int(p["survived"])
    return {k: vivants[k] / total[k] for k in total}   # dictionnaire en compréhension
print(taux(donnees, lambda p: int(p["pclass"])))
\`\`\`

> **À pratiquer →** [Titanic : statistiques sur un CSV](exo:titanic-csv)

## 5. Pipeline : afficher ≠ retourner (TD6)

Une fonction d'analyse **compose** des briques déjà testées : \`ajoute_bonus_new\` → \`moyenne\` → \`attribue_mentions\` → (\`sauvegarde_csv\`).

- \`print\` sert à l'**affichage** pour l'humain ; \`return\` transmet un **résultat** réutilisable. Une fonction sans \`return\` renvoie \`None\`.
- Une cascade \`if / elif / else\` teste les seuils **du plus haut au plus bas** : le premier vrai gagne.
- Un paramètre optionnel (\`export_csv=False\`) active une étape supplémentaire.
- \`"#" * 5\` répète une chaîne : pratique pour un histogramme texte.

\`\`\`python-run
def mention(note):
    if note >= 16:
        return "Très bien"
    elif note >= 14:          # ici on sait déjà que note < 16
        return "Bien"
    elif note >= 10:
        return "Passable"
    return "Fail"

notes = {"Alice": 15, "Bob": 8}
mentions = {nom: mention(n) for nom, n in notes.items()}
print(mentions)
for nom, n in notes.items():
    print(f"{nom} : {'#' * n}")
\`\`\`

> **À pratiquer →** [Pipeline : mentions, analyse et export CSV](exo:pipeline-bulletin)

## 6. Graphes : représentation et parcours (TD2bis)

Un graphe = **sommets** + **arêtes**. On le stocke en **liste d'adjacence** : un \`dict\` qui associe à chaque sommet l'**ensemble** de ses voisins.
Graphe **non orienté** : chaque arête \`(a, b)\` est enregistrée **dans les deux sens**.

\`\`\`python-run
g = {}
for a, b in [(1, 2), (1, 3), (2, 4)]:
    g.setdefault(a, set()).add(b)     # crée l'ensemble vide la 1re fois
    g.setdefault(b, set()).add(a)
print(g)                              # {1: {2, 3}, 2: {1, 4}, 3: {1}, 4: {2}}
\`\`\`

**Parcours en largeur** (BFS) : une **file** — on traite les sommets dans l'ordre de découverte, niveau par niveau.
**Parcours en profondeur** (DFS) : une **pile**, ou une fonction **récursive** (on s'enfonce le plus loin possible avant de revenir).
Dans les deux cas on garde un ensemble \`vus\` pour ne jamais traiter un sommet deux fois, et on visite les voisins dans l'ordre \`sorted(graphe[s])\` pour un résultat déterministe.

\`\`\`python-run
g = {1: {2, 3}, 2: {1, 4}, 3: {1}, 4: {2}}
vus, file, ordre = {1}, [1], []
while file:
    s = file.pop(0)                  # on retire le PREMIER : file FIFO
    ordre.append(s)
    for v in sorted(g[s]):
        if v not in vus:
            vus.add(v)               # marqué dès l'ajout dans la file
            file.append(v)
print("largeur :", ordre)

ordre = []
def visiter(s):                      # fonction définie DANS une autre : elle voit ordre et g
    ordre.append(s)
    for v in sorted(g[s]):
        if v not in ordre:
            visiter(v)
visiter(1)
print("profondeur :", ordre)
\`\`\`

**À manipuler** : même graphe, même départ, deux ordres de visite. Regardez ce qui attend dans la file et dans la pile.

\`\`\`viz
graphe
\`\`\`

> **À pratiquer →** [Graphes : création et parcours](exo:graphes-parcours)

## 7. Détecter un cycle (graphe non orienté)

Pendant un parcours en profondeur, si l'on rencontre un voisin **déjà visité** qui n'est **pas le parent** dont on vient, on a trouvé un cycle.
On empile donc des couples \`(sommet, parent)\`. Et comme le graphe peut avoir **plusieurs composantes**, on relance un parcours depuis chaque sommet non encore vu.

\`\`\`
1 — 2 — 3        depuis 1 : pile [(1, None)] → 2 (parent 1) → 3 (parent 2)
     \  |        en 3 : voisin 2 = parent → ignoré ; voisin 4 non vu → empilé
       4         en 4 : voisin 2 déjà vu et ≠ parent 3 → CYCLE 2-3-4
\`\`\`

> **À pratiquer →** [Détection de cycles dans un graphe non orienté](exo:detecter-cycle)
`,
    cheatSheetTable: {
      caption: "Chaînes, fichiers, CSV, graphes",
      headers: ["Écriture", "Rôle"],
      rows: [
        ["s[i] / s[-1] / s[d:f:p]", "caractère / dernier / tranche (f exclue)"],
        ["s.split() / s.split(',')", "découper (espaces / virgules)"],
        ["' '.join(liste)", "recoller une liste de chaînes"],
        ["m.capitalize() / s.upper()", "1re lettre en majuscule / tout en majuscules"],
        ["s.strip()", "retirer espaces et '\\n' aux extrémités"],
        ["'{} et {}'.format(a, b)", "remplir un gabarit"],
        ["with open(nom, encoding='utf-8') as f: f.read()", "lire tout le fichier"],
        ["with open(nom, 'w', encoding='utf-8') as f: f.write(t)", "écrire (écrase ; pas de '\\n' automatique)"],
        ["dict(zip(entetes, valeurs))", "une ligne CSV → dictionnaire"],
        ["int(x) / float(x)", "convertir une valeur lue (toujours une chaîne)"],
        ["lambda p: p['sex']", "critère de groupement passé en paramètre"],
        ["{k: f(v) for k, v in d.items()}", "dictionnaire en compréhension"],
        ["'#' * n", "répéter une chaîne (histogramme)"],
        ["g.setdefault(a, set()).add(b)", "ajouter une arête (liste d'adjacence)"],
        ["file.pop(0) / pile.pop()", "retirer le premier (BFS) / le dernier (DFS)"],
      ],
    },
    memoryNote: md`
**Parcours sur \`{1: {2, 3}, 2: {1, 4}, 3: {1}, 4: {2}}\` depuis 1 :**

\`\`\`
      1
     / \
    2   3          largeur   : 1, 2, 3, 4   (niveau par niveau, une FILE)
    |              profondeur: 1, 2, 4, 3   (on descend d'abord, une PILE / récursion)
    4
\`\`\`

**État de la file en largeur :** \`[1]\` → \`[2, 3]\` → \`[3, 4]\` → \`[4]\` → \`[]\`.

**Pièges :**
- \`s[3] = 'a'\` → \`TypeError\` : une chaîne ne se modifie pas.
- \`" ".join([1, 2])\` → \`TypeError\` : \`join\` n'accepte que des chaînes.
- \`f.write\` n'ajoute pas de \`"\n"\` ; le mode \`"w"\` efface le fichier existant.
- Les valeurs lues dans un CSV sont des **chaînes** : \`"16" < "8"\` est vrai (ordre lexicographique) !
- Découpe en lignes : oublier d'ajouter la **dernière** ligne après la boucle.
- Parcours : marquer un sommet comme **vu au moment où on le met dans la file**, sinon il peut être ajouté deux fois.
- Cycle : en non orienté, le retour vers le **parent** n'est pas un cycle.
`,
    interactiveExampleCode: md`
def creer_graphe(aretes):
    g = {}
    for a, b in aretes:
        g.setdefault(a, set()).add(b)
        g.setdefault(b, set()).add(a)
    return g

def parcours_largeur(graphe, depart):
    vus = {depart}
    file = [depart]
    ordre = []
    while file:
        s = file.pop(0)
        ordre.append(s)
        print("traite", s, "| file restante :", file)
        for v in sorted(graphe[s]):
            if v not in vus:
                vus.add(v)
                file.append(v)
    return ordre

g = creer_graphe([(1, 2), (1, 3), (2, 3), (2, 4)])
print(g)
print(parcours_largeur(g, 1))
`,
    quickQuiz: [
      {
        question: md`Avec \`s = "Bonjour tout le monde"\`, que vaut \`s[0] + s[-4:-6:-1] + "b" + s[-1]\` ?`,
        options: ["'Bonbe'", "'Bombe'", "'Bmobe'", "'Bonde'"],
        correctIndex: 1,
        explanation: md`\`s[-4:-6:-1]\` lit \`s[-4]\` puis \`s[-5]\` : "o" puis "m" (fin de "monde"). On obtient B + om + b + e = **"Bombe"**.`,
      },
      {
        question: md`Quelle structure utilise un parcours **en largeur** ?`,
        options: ["Une pile", "Une file", "Un dictionnaire trié", "Une matrice"],
        correctIndex: 1,
        explanation: md`Premier découvert, premier traité (FIFO) : c'est une **file**. Le parcours en profondeur utilise une pile (ou la récursion).`,
      },
      {
        question: md`Dans un CSV lu à la main, \`ligne["age"]\` vaut \`"16"\`. Que vaut \`ligne["age"] < "8"\` ?`,
        options: ["False", "True", "TypeError", "None"],
        correctIndex: 1,
        explanation: md`Ce sont des **chaînes**, comparées caractère par caractère : "1" < "8" donc True. Il faut convertir : \`float(ligne["age"]) < 8\`.`,
      },
    ],
  },
  exercises: [
    {
      id: "chaines-majuscules-occurrences",
      title: "Majuscules et occurrences des mots",
      difficulty: "Facile",
      isPaperModeAvailable: true,
      tags: ["str", "split", "join", "dict", "TD4"],
      descriptionMarkdown: md`
TD4, exercices 2 et 3.

1. \`majuscules(s)\` retourne la chaîne obtenue en mettant une **majuscule au début de chaque mot** (mots séparés par des espaces).
2. \`occurrences_mots(s)\` retourne le **dictionnaire des occurrences des mots** (au sens de \`split\` : la ponctuation fait partie du mot).

\`\`\`python
majuscules("l'objectif est de trouver dans un texte non")
# "L'objectif Est De Trouver Dans Un Texte Non"
occurrences_mots("bonjour à tous, bonjour tous tous bonjour")
# {"bonjour": 3, "à": 1, "tous,": 1, "tous": 2}
\`\`\`
`,
      constraints: ["On ne peut pas modifier un caractère d'une chaîne (str immuable)."],
      hints: ["`split`, `capitalize`, puis `\" \".join(...)`.", "`occurrences_mots` : le schéma canonique sur `s.split()`."],
      starterCode: md`
def majuscules(s):
    pass


def occurrences_mots(s):
    pass
`,
      solutionCode: md`
def majuscules(s):
    mots = []
    for mot in s.split():
        mots.append(mot.capitalize())
    return " ".join(mots)


def occurrences_mots(s):
    d = {}
    for mot in s.split():
        d[mot] = d.get(mot, 0) + 1
    return d
`,
      testCases: [
        T('majuscules("l\'objectif est de trouver dans un texte non")', '"L\'objectif Est De Trouver Dans Un Texte Non"'),
        T('occurrences_mots("bonjour à tous, bonjour tous tous bonjour")', '{"bonjour": 3, "à": 1, "tous,": 1, "tous": 2}'),
        H('majuscules("")', '""'),
        H('majuscules("éCOLE de python")', '"École De Python"'),
        H('occurrences_mots("")', "{}"),
        H('occurrences_mots("a  a\\nb")', '{"a": 2, "b": 1}', "espaces multiples et retour à la ligne"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`TD4, exercice 1 — **que fait ce programme ?** Explicitez les affichages.`,
          code: md`
s = "Bonjour"
s += " tout le monde"
print(s[0]+s[-4:-6:-1]+"b"+ s[-1])
for x in s.split()[2]:
    print(x)
p = "{} patates coutent {} euros."
print(p.format(10,2))
print(s.upper())
print(s.isnumeric())
# s[3] = 'a'
`,
          questions: [
            { question: "Affichage de la ligne 3 ?", answer: "Bombe" },
            { question: "Combien de lignes affiche la boucle des lignes 4-5 ?", answer: "2" },
            { question: "Affichage de la ligne 7 ?", answer: "10 patates coutent 2 euros." },
            { question: "Affichage de la ligne 9 ?", answer: "False" },
            { question: "Erreur levée si on décommente la ligne 10 ?", answer: "TypeError" },
          ],
          steps: [
            { explanation: "`+=` crée une **nouvelle** chaîne réaffectée à `s`.", memory: 's = "Bonjour tout le monde"   (21 caractères)\n                      ...m  o  n  d  e\n                     -5 -4 -3 -2 -1' },
            { explanation: "`s[0]` = 'B' ; `s[-4:-6:-1]` = s[-4] + s[-5] = 'o' + 'm' ; puis 'b' et `s[-1]` = 'e' → **Bombe**." },
            { explanation: "`s.split()` = `['Bonjour', 'tout', 'le', 'monde']`, l'indice 2 est `'le'` ; on itère sur ses caractères : `l` puis `e` (2 lignes)." },
            { explanation: "`format` remplace les `{}` dans l'ordre ; `upper()` → `BONJOUR TOUT LE MONDE` ; `isnumeric()` → `False` (il y a des lettres)." },
            { explanation: "`s[3] = 'a'` : les chaînes sont immuables → `TypeError: 'str' object does not support item assignment`." },
          ],
        },
      ],
    },
    {
      id: "fichiers-mots-5",
      title: "Fichiers : extraire les mots de 5 caractères",
      difficulty: "Moyen",
      isPaperModeAvailable: false,
      tags: ["fichiers", "open", "TD4"],
      setupFiles: { "data.txt": DATA_TXT },
      descriptionMarkdown: md`
TD4, exercice 4. Un fichier \`data.txt\` est présent dans le répertoire courant. On veut construire \`data5.txt\` contenant **tous les mots de longueur 5** de \`data.txt\`.

1. \`charge(nom)\` : retourne la liste des mots contenus dans le fichier (un mot = morceau de texte entouré d'espaces, \`"z43a,"\` est un mot) ;
2. \`selecteur_longueur(l, n)\` : retourne la liste des chaînes de \`l\` de longueur \`n\` ;
3. \`sauve(nom, l)\` : écrit dans le fichier \`nom\` les chaînes de \`l\` **séparées par des espaces** ;
4. \`mots5(source, destination)\` : répond à la question en réutilisant les trois fonctions, et **retourne** la liste des mots écrits.

Contenu de \`data.txt\` :

\`\`\`
${DATA_TXT}\`\`\`
`,
      constraints: ["Ouvrir les fichiers avec `encoding=\"utf-8\"`.", "Utiliser `with` pour fermer les fichiers."],
      hints: ["`f.read().split()` découpe sur tous les espaces et sauts de ligne.", "`sauve` : `f.write(\" \".join(l))`."],
      starterCode: md`
def charge(nom):
    pass


def selecteur_longueur(l, n):
    pass


def sauve(nom, l):
    pass


def mots5(source, destination):
    pass
`,
      solutionCode: md`
def charge(nom):
    with open(nom, encoding="utf-8") as f:
        return f.read().split()


def selecteur_longueur(l, n):
    res = []
    for mot in l:
        if len(mot) == n:
            res.append(mot)
    return res


def sauve(nom, l):
    with open(nom, "w", encoding="utf-8") as f:
        f.write(" ".join(l))


def mots5(source, destination):
    mots = selecteur_longueur(charge(source), 5)
    sauve(destination, mots)
    return mots
`,
      testCases: [
        T('charge("data.txt")[:4]', '["Le", "z43a,", "du", "TD4"]'),
        T('selecteur_longueur(["livre", "a", "table", "abc"], 5)', '["livre", "table"]'),
        T('(sauve("sortie.txt", ["ab", "cd"]), open("sortie.txt", encoding="utf-8").read())[1]', '"ab cd"', false, 'contenu de sortie.txt après sauve("sortie.txt", ["ab", "cd"])'),
        H('mots5("data.txt", "data5.txt")', '["z43a,", "texte", "entre", "Notre", "texte", "comme", "livre", "table", "ordre", "aussi", "12345"]'),
        H('(mots5("data.txt", "data5.txt"), open("data5.txt", encoding="utf-8").read())[1]', '"z43a, texte entre Notre texte comme livre table ordre aussi 12345"', "contenu de data5.txt"),
        H('len(charge("data.txt"))', "39"),
        H('selecteur_longueur([], 5)', "[]"),
      ],
    },
    {
      id: "decoupe-lignes",
      title: "Découper un texte en lignes de 24 caractères",
      difficulty: "Moyen",
      isPaperModeAvailable: false,
      tags: ["str", "algorithme glouton", "TD4"],
      descriptionMarkdown: md`
TD4, exercice 5. Écrire \`decoupe_lignes(s, largeur=24)\` qui renvoie une liste de chaînes contenant chacune **au plus \`largeur\` caractères**,
**sans découper les mots**. Chaque chaîne est une suite de mots **chacun suivi d'un espace** (elle se termine donc par un espace).
Si un mot ne rentre pas, on le met sur la chaîne suivante. (Un mot plus long que \`largeur\` est placé seul sur sa ligne.)

\`\`\`python
decoupe_lignes("anticonstitutionnellement est un mot long", 10)
# ["anticonstitutionnellement ", "est un ", "mot long "]
\`\`\`
`,
      constraints: ["Un seul parcours des mots : $O(n)$."],
      hints: ["Garder la ligne courante ; avant d'ajouter `mot + \" \"`, vérifier que la longueur totale reste ≤ largeur.", "Ne pas oublier d'ajouter la dernière ligne en sortie de boucle."],
      starterCode: md`
def decoupe_lignes(s, largeur=24):
    pass
`,
      solutionCode: md`
def decoupe_lignes(s, largeur=24):
    lignes = []
    courante = ""
    for mot in s.split():
        if courante and len(courante) + len(mot) + 1 > largeur:
            lignes.append(courante)
            courante = ""
        courante += mot + " "
    if courante:
        lignes.append(courante)
    return lignes
`,
      testCases: [
        T('decoupe_lignes("anticonstitutionnellement est un mot long", 10)', '["anticonstitutionnellement ", "est un ", "mot long "]'),
        T(
          'decoupe_lignes("Le chat de la voisine dort paisiblement sur le canapé du salon depuis ce matin, sans se soucier du bruit de la rue ni des oiseaux.")',
          '["Le chat de la voisine ", "dort paisiblement sur ", "le canapé du salon ", "depuis ce matin, sans ", "se soucier du bruit de ", "la rue ni des oiseaux. "]',
        ),
        H('decoupe_lignes("")', "[]"),
        H('decoupe_lignes("abc", 4)', '["abc "]', "exactement la largeur"),
        H('decoupe_lignes("abcd e", 4)', '["abcd ", "e "]'),
        H('all(len(l) <= 24 for l in decoupe_lignes("mot " * 200))', "True"),
      ],
    },
    {
      id: "titanic-csv",
      title: "Titanic : statistiques sur un CSV",
      difficulty: "Type Annale",
      isPaperModeAvailable: false,
      tags: ["CSV", "fichiers", "dict", "TD4"],
      setupFiles: { "data1.csv": TITANIC },
      descriptionMarkdown: md`
TD4, exercice 6. Le fichier \`data1.csv\` contient un extrait (fictif, 16 passagers) au format de la base **Titanic** : colonnes \`pclass\`, \`survived\` (1 = survivant), \`name\`, \`sex\`, \`age\`, \`fare\`.

1. \`charger_csv(nom)\` : liste de dictionnaires, un par ligne, clés = noms des colonnes, **valeurs = chaînes** (telles que lues).
2. \`survivants_par_sexe(donnees)\` : \`{"female": nb, "male": nb}\` — nombre de survivants par sexe.
3. \`taux_survie_par_classe(donnees)\` : \`{1: taux, 2: taux, 3: taux}\` (clés **entières**, taux entre 0 et 1).
4. \`taux_survie_age_sexe(donnees)\` : dictionnaire \`{(classe_age, sexe): taux}\` avec les classes d'âge \`"enfant"\` (< 18 ans), \`"adulte"\` (18 à 59) et \`"senior"\` (≥ 60). Seules les combinaisons présentes apparaissent.

\`\`\`
${TITANIC}\`\`\`
`,
      constraints: ["Penser à convertir `survived`, `pclass` et `age` (chaînes → nombres).", "Un taux = survivants / effectif du groupe."],
      hints: [
        "`entetes = lignes[0].split(\",\")` puis `dict(zip(entetes, ligne.split(\",\")))`.",
        "Pour un taux : compter deux dictionnaires en parallèle, `total[cle]` et `survivants[cle]`.",
        "Écrire une petite fonction `classe_age(age)` qui renvoie \"enfant\", \"adulte\" ou \"senior\".",
      ],
      starterCode: md`
def charger_csv(nom):
    pass


def survivants_par_sexe(donnees):
    pass


def taux_survie_par_classe(donnees):
    pass


def taux_survie_age_sexe(donnees):
    pass
`,
      solutionCode: md`
def charger_csv(nom):
    with open(nom, encoding="utf-8") as f:
        lignes = f.read().strip().split("\n")
    entetes = lignes[0].split(",")
    return [dict(zip(entetes, ligne.split(","))) for ligne in lignes[1:]]


def survivants_par_sexe(donnees):
    res = {}
    for p in donnees:
        if p["survived"] == "1":
            res[p["sex"]] = res.get(p["sex"], 0) + 1
    return res


def _taux(donnees, cle):
    total, vivants = {}, {}
    for p in donnees:
        k = cle(p)
        total[k] = total.get(k, 0) + 1
        vivants[k] = vivants.get(k, 0) + int(p["survived"])
    return {k: vivants[k] / total[k] for k in total}


def taux_survie_par_classe(donnees):
    return _taux(donnees, lambda p: int(p["pclass"]))


def classe_age(age):
    if age < 18:
        return "enfant"
    if age < 60:
        return "adulte"
    return "senior"


def taux_survie_age_sexe(donnees):
    return _taux(donnees, lambda p: (classe_age(float(p["age"])), p["sex"]))
`,
      testCases: [
        T('charger_csv("data1.csv")[0]', '{"pclass": "1", "survived": "1", "name": "Martin Alice", "sex": "female", "age": "29", "fare": "211.34"}'),
        T('survivants_par_sexe(charger_csv("data1.csv"))', '{"female": 6, "male": 2}'),
        T('taux_survie_par_classe(charger_csv("data1.csv"))', "{1: 0.6, 2: 0.6, 3: 2 / 6}"),
        H('len(charger_csv("data1.csv"))', "16"),
        H(
          'taux_survie_age_sexe(charger_csv("data1.csv"))',
          '{("adulte", "female"): 2 / 3, ("adulte", "male"): 0.2, ("senior", "male"): 0.0, ("enfant", "female"): 1.0, ("enfant", "male"): 0.5, ("senior", "female"): 0.0}',
        ),
        H('survivants_par_sexe([])', "{}"),
      ],
    },
    {
      id: "pipeline-bulletin",
      title: "Pipeline : mentions, analyse et export CSV",
      difficulty: "Moyen",
      isPaperModeAvailable: true,
      tags: ["fonctions", "composition", "CSV", "TD6"],
      descriptionMarkdown: md`
TD6, parties 1.2 à 1.4 et 3.1.

1. \`mention(note)\` : \`"Très bien"\` si note ≥ 16, \`"Bien"\` si 14 ≤ note < 16, \`"Assez Bien"\` si 12 ≤ note < 14, \`"Passable"\` si 10 ≤ note < 12, \`"Fail"\` sinon.
2. \`attribue_mentions(notes)\` : **nouveau** dict \`{nom: mention}\` (réutilise \`mention\`, ne modifie pas \`notes\`).
3. \`filtre_par_mention(notes, mention_recherchee)\` : liste des étudiants ayant cette mention.
4. \`sauvegarde_csv(d, nom_fichier)\` : écrit une ligne \`nom;valeur\` par étudiant (terminée par \`"\n"\`).
5. \`analyse(notes, bonus, export_csv=False)\` : construit le dict avec bonus, **affiche** \`Moyenne après bonus : X\`, **retourne** le dict des mentions ; si \`export_csv\` est vrai, sauvegarde les mentions dans \`"resultats.csv"\`.
6. \`histogramme(d)\` : renvoie la chaîne de l'histogramme texte, une ligne \`clé : ###\` par clé (autant de \`#\` que la valeur), lignes séparées par \`"\n"\`.

Les fonctions \`ajoute_bonus_new\` et \`moyenne\` (module 1) sont fournies.
`,
      constraints: ["Afficher une information et la retourner ne sont pas la même chose."],
      hints: [
        "Pour `mention`, tester les seuils du plus haut au plus bas avec `if / elif`.",
        "`def analyse(notes, bonus, export_csv=False):`",
        "`histogramme` : `\"\\n\".join(f\"{k} : {'#' * v}\" for k, v in d.items())`.",
      ],
      starterCode: md`
def ajoute_bonus_new(notes, bonus):
    return {nom: note + bonus for nom, note in notes.items()}


def moyenne(notes):
    return sum(notes.values()) / len(notes) if notes else None


def mention(note):
    pass


def attribue_mentions(notes):
    pass


def filtre_par_mention(notes, mention_recherchee):
    pass


def sauvegarde_csv(d, nom_fichier):
    pass


def analyse(notes, bonus, export_csv=False):
    pass


def histogramme(d):
    pass
`,
      solutionCode: md`
def ajoute_bonus_new(notes, bonus):
    return {nom: note + bonus for nom, note in notes.items()}


def moyenne(notes):
    return sum(notes.values()) / len(notes) if notes else None


def mention(note):
    if note >= 16:
        return "Très bien"
    elif note >= 14:
        return "Bien"
    elif note >= 12:
        return "Assez Bien"
    elif note >= 10:
        return "Passable"
    return "Fail"


def attribue_mentions(notes):
    return {nom: mention(note) for nom, note in notes.items()}


def filtre_par_mention(notes, mention_recherchee):
    return [nom for nom, m in attribue_mentions(notes).items() if m == mention_recherchee]


def sauvegarde_csv(d, nom_fichier):
    with open(nom_fichier, "w", encoding="utf-8") as f:
        for nom, valeur in d.items():
            f.write(f"{nom};{valeur}\n")


def analyse(notes, bonus, export_csv=False):
    avec_bonus = ajoute_bonus_new(notes, bonus)
    print("Moyenne après bonus :", moyenne(avec_bonus))
    mentions = attribue_mentions(avec_bonus)
    if export_csv:
        sauvegarde_csv(mentions, "resultats.csv")
    return mentions


def histogramme(d):
    return "\n".join(f"{k} : {'#' * v}" for k, v in d.items())
`,
      testCases: [
        T("[mention(n) for n in (17, 15, 12, 10, 9.5)]", '["Très bien", "Bien", "Assez Bien", "Passable", "Fail"]'),
        T('analyse({"Alice": 12, "Bob": 8, "Chloé": 15, "David": 17}, 1)', '{"Alice": "Assez Bien", "Bob": "Fail", "Chloé": "Très bien", "David": "Très bien"}'),
        T('histogramme({"Alice": 3, "Bob": 1})', '"Alice : ###\\nBob : #"'),
        H('filtre_par_mention({"Alice": 12, "Bob": 16, "Chloé": 18}, "Très bien")', '["Bob", "Chloé"]'),
        H('(lambda n: (attribue_mentions(n), n)[1])({"A": 12})', '{"A": 12}', "notes n'est pas modifié"),
        H('(analyse({"A": 13, "B": 9}, 1, export_csv=True), open("resultats.csv", encoding="utf-8").read())[1]', '"A;Bien\\nB;Passable\\n"'),
        H("[mention(n) for n in (16, 14, 11.99)]", '["Très bien", "Bien", "Passable"]', "bornes"),
        H("histogramme({})", '""'),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`TD6, question 1.3 b). Avec ces données, que fait l'appel ?`,
          code: md`
notes = {"Alice": 12, "Bob": 8, "Chloé": 15, "David": 17}
r = analyse(notes, 1)
`,
          questions: [
            { question: "Quelle moyenne est affichée ?", answer: "14.0", accepted: ["14"] },
            { question: "Mention retournée pour Chloé ?", answer: "Très bien" },
            { question: "Que vaut `notes[\"Bob\"]` après l'appel ?", answer: "8" },
          ],
          steps: [
            { explanation: "`ajoute_bonus_new` construit un **nouveau** dictionnaire : `notes` n'est pas modifié.", memory: "avec_bonus = {'Alice': 13, 'Bob': 9, 'Chloé': 16, 'David': 18}\nnotes      = {'Alice': 12, 'Bob': 8, 'Chloé': 15, 'David': 17}" },
            { explanation: "Moyenne : (13 + 9 + 16 + 18) / 4 = 56 / 4 = **14.0** (une division `/` donne toujours un float). C'est **affiché**, pas retourné." },
            { explanation: "Mentions : 13 → Assez Bien, 9 → Fail, 16 → Très bien, 18 → Très bien. Ce dictionnaire est **retourné** dans `r`." },
          ],
        },
      ],
    },
    {
      id: "graphes-parcours",
      title: "Graphes : création et parcours (largeur, profondeur)",
      difficulty: "Moyen",
      isPaperModeAvailable: true,
      tags: ["graphes", "BFS", "DFS", "TD2bis"],
      descriptionMarkdown: md`
Feuille bonus « Introduction aux graphes », exercices 1 à 3. Graphe **non orienté**, représenté par un dictionnaire \`{sommet: ensemble des voisins}\`.

1. \`creer_graphe(aretes)\` : à partir d'une liste de paires, renvoie la liste d'adjacence.
2. \`parcours_largeur(graphe, depart)\` : liste des sommets dans l'ordre du parcours **en largeur**.
3. \`parcours_profondeur(graphe, depart)\` : liste des sommets dans l'ordre du parcours **en profondeur**.

Les voisins d'un sommet sont toujours examinés **par ordre croissant**.

\`\`\`python
creer_graphe([(1, 2), (1, 3), (2, 3), (2, 4)])   # {1: {2, 3}, 2: {1, 3, 4}, 3: {1, 2}, 4: {2}}
graphe = {1: {2, 3}, 2: {1, 4}, 3: {1}, 4: {2}}
parcours_largeur(graphe, 1)      # [1, 2, 3, 4]
parcours_profondeur(graphe, 1)   # [1, 2, 4, 3]
\`\`\`
`,
      constraints: ["$O(S + A)$ pour chaque parcours.", "Seuls les sommets accessibles depuis `depart` sont listés."],
      hints: [
        "`g.setdefault(a, set()).add(b)` et symétriquement pour `b`.",
        "Largeur : une file `[depart]`, un ensemble `vus`, et `sorted(graphe[s])`.",
        "Profondeur : une fonction récursive `visiter(s)` qui ajoute `s` puis visite chaque voisin non vu.",
      ],
      starterCode: md`
def creer_graphe(aretes):
    pass


def parcours_largeur(graphe, depart):
    pass


def parcours_profondeur(graphe, depart):
    pass
`,
      solutionCode: md`
def creer_graphe(aretes):
    g = {}
    for a, b in aretes:
        g.setdefault(a, set()).add(b)
        g.setdefault(b, set()).add(a)
    return g


def parcours_largeur(graphe, depart):
    vus = {depart}
    file = [depart]
    ordre = []
    while file:
        s = file.pop(0)
        ordre.append(s)
        for v in sorted(graphe[s]):
            if v not in vus:
                vus.add(v)
                file.append(v)
    return ordre


def parcours_profondeur(graphe, depart):
    ordre = []
    vus = set()

    def visiter(s):
        vus.add(s)
        ordre.append(s)
        for v in sorted(graphe[s]):
            if v not in vus:
                visiter(v)

    visiter(depart)
    return ordre
`,
      testCases: [
        T("creer_graphe([(1, 2), (1, 3), (2, 3), (2, 4)])", "{1: {2, 3}, 2: {1, 3, 4}, 3: {1, 2}, 4: {2}}"),
        T(`parcours_largeur(${GRAPHE}, 1)`, "[1, 2, 3, 4]"),
        T(`parcours_profondeur(${GRAPHE}, 1)`, "[1, 2, 4, 3]"),
        H("parcours_largeur({1: {2, 5}, 2: {1, 3}, 3: {2, 4}, 4: {3}, 5: {1}}, 1)", "[1, 2, 5, 3, 4]"),
        H("parcours_profondeur({1: {2, 5}, 2: {1, 3}, 3: {2, 4}, 4: {3}, 5: {1}}, 1)", "[1, 2, 3, 4, 5]"),
        H("parcours_largeur({1: set(), 2: {3}, 3: {2}}, 1)", "[1]", "sommet isolé"),
        H("creer_graphe([])", "{}"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`Parcours **en largeur** depuis 1 sur le graphe ci-dessous (voisins par ordre croissant). Donnez l'état de la file.`,
          code: md`
graphe = {1: {2, 5}, 2: {1, 3}, 3: {2, 4}, 4: {3}, 5: {1}}
parcours_largeur(graphe, 1)
`,
          questions: [
            { question: "Contenu de la file juste après avoir traité le sommet 1 ?", answer: "[2, 5]" },
            { question: "Ordre de parcours final ?", answer: "[1, 2, 5, 3, 4]" },
            { question: "Et en profondeur ?", answer: "[1, 2, 3, 4, 5]" },
          ],
          steps: [
            { explanation: "On traite 1 : ses voisins 2 et 5 sont ajoutés (et marqués vus).", memory: "ordre = [1]          file = [2, 5]" },
            { explanation: "On traite 2 : voisin 1 déjà vu, 3 ajouté.", memory: "ordre = [1, 2]       file = [5, 3]" },
            { explanation: "On traite 5 (rien de neuf), puis 3 (ajoute 4), puis 4.", memory: "ordre = [1, 2, 5, 3, 4]   file = []" },
            { explanation: "En profondeur on s'enfonce : 1 → 2 → 3 → 4, on remonte jusqu'à 1, puis 5." },
          ],
        },
      ],
    },
    {
      id: "detecter-cycle",
      title: "Détection de cycles dans un graphe non orienté",
      difficulty: "Type Annale",
      isPaperModeAvailable: false,
      tags: ["graphes", "DFS", "TD2bis"],
      descriptionMarkdown: md`
Feuille bonus « Introduction aux graphes », exercice 4. Écrire \`detecter_cycle(graphe)\` qui renvoie \`True\` s'il existe un cycle dans le graphe **non orienté**, \`False\` sinon.
Le graphe peut avoir **plusieurs composantes** (non connexe).

\`\`\`python
detecter_cycle({1: {2}, 2: {1, 3}, 3: {2, 4}, 4: {3, 1}})   # True  (1-2-3-4-1)
detecter_cycle({1: {2, 3}, 2: {1}, 3: {1}})               # False (arbre)
\`\`\`
`,
      constraints: ["$O(S + A)$.", "Attention : dans un graphe non orienté, revenir vers le **parent** n'est pas un cycle."],
      hints: [
        "DFS avec mémorisation du parent : `visiter(s, parent)`.",
        "Si un voisin `v` est déjà vu **et** `v != parent` → cycle.",
        "Lancer le DFS depuis chaque sommet non encore visité (plusieurs composantes).",
      ],
      starterCode: md`
def detecter_cycle(graphe):
    pass
`,
      solutionCode: md`
def detecter_cycle(graphe):
    vus = set()
    for depart in graphe:
        if depart in vus:
            continue
        pile = [(depart, None)]
        vus.add(depart)
        while pile:
            s, parent = pile.pop()
            for v in graphe[s]:
                if v not in vus:
                    vus.add(v)
                    pile.append((v, s))
                elif v != parent:
                    return True
    return False
`,
      testCases: [
        T("detecter_cycle({1: {2}, 2: {1, 3}, 3: {2, 4}, 4: {3, 1}})", "True"),
        T("detecter_cycle({1: {2, 3}, 2: {1}, 3: {1}})", "False"),
        H("detecter_cycle({})", "False"),
        H("detecter_cycle({1: {2}, 2: {1}, 3: {4, 5}, 4: {3, 5}, 5: {3, 4}})", "True", "cycle dans la 2e composante"),
        H("detecter_cycle({1: {2}, 2: {1, 3}, 3: {2}})", "False", "chaîne"),
        H("detecter_cycle({1: set(), 2: set()})", "False"),
        H("detecter_cycle({1: {2, 3}, 2: {1, 3}, 3: {1, 2}})", "True", "triangle"),
      ],
    },
  ],
};

export default mod;
