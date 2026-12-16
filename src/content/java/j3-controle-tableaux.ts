import type { Module } from "../../lib/types.ts";
import { H, md, T } from "../md.ts";

const mod: Module = {
  id: "java-controle-tableaux",
  language: "java",
  chapterNumber: 3,
  title: "Contrôle de flux & tableaux multidimensionnels",
  tagline: "TD 4, 5, 6 : comptage for / do-while, nombre premier, appréciations, mois (switch), tri décroissant, transposée, cube 3D, nombre mystère.",
  lesson: {
    summaryMarkdown: md`
Ce chapitre couvre les TD 4, 5 et 6 : boucles, conditions, \`switch\`, arithmétique entière, puis tableaux à 1, 2 et 3 dimensions.
Les sept exercices de l'arène sont reliés à leur section.

## 1. Boucles : \`for\`, \`while\`, \`do … while\`

| Boucle | Quand l'utiliser | Particularité |
|---|---|---|
| \`for (int i = debut; i <= fin; i += pas)\` | nombre de tours connu | initialisation ; condition ; incrément |
| \`while (condition) { ... }\` | on ne sait pas combien de tours | peut faire **0** tour |
| \`do { ... } while (condition);\` | il faut au moins un passage (saisie) | fait **au moins 1** tour |

**Construire un résultat dans une boucle.** Au lieu d'afficher, les exercices demandent de **renvoyer** une chaîne : on part de \`""\`,
on concatène à chaque tour, et \`trim()\` retire l'espace final.

\`\`\`java-run
public class Boucles {
    public static String compter(int debut, int fin, int pas) {
        String res = "";
        for (int i = debut; i <= fin; i += pas) {
            res = res + i + " ";
        }
        return res.trim();
    }

    public static void main(String[] args) {
        System.out.println(compter(1, 10, 2));     // "1 3 5 7 9"
        int j = 10;
        do {
            System.out.print(j + " ");    // s'exécute une fois même si j > 5
            j++;
        } while (j <= 5);
        System.out.println();
        System.out.println("[" + compter(10, 5, 1) + "]");   // for : 0 tour → ""
    }
}
\`\`\`

> **À pratiquer →** [Comptage par pas de 1, 2 puis 5](exo:comptage-for-dowhile)

## 2. Arithmétique entière : \`%\` et \`/\`

Entre deux \`int\`, \`/\` est la **division entière** et \`%\` le **reste** :

| Expression | Valeur | Usage |
|---|---|---|
| \`17 % 5\` | \`2\` | reste de la division |
| \`n % d == 0\` | \`true\` si \`d\` divise \`n\` | tester un diviseur |
| \`n % 10\` | chiffre des **unités** | \`7462319 % 10 = 9\` |
| \`n / 10\` | \`n\` sans son dernier chiffre | \`7462319 / 10 = 746231\` |

**Nombre premier** : \`n ≥ 2\` sans diviseur entre 2 et \`n - 1\`. Il suffit de tester \`d\` tant que \`d * d <= n\` : si \`n = a × b\`, l'un des deux est \`≤ √n\`.
Dès qu'un diviseur est trouvé, on peut **sortir de la méthode** avec \`return false\` : inutile de continuer.

\`\`\`java-run
public class Arith {
    public static boolean estPremier(int n) {
        if (n < 2) return false;
        for (int d = 2; d * d <= n; d++) {
            if (n % d == 0) return false;      // sortie anticipée
        }
        return true;                           // aucun diviseur trouvé
    }

    public static int chiffre(int n, int rang) {   // rang 0 = unités, 1 = dizaines…
        for (int i = 0; i < rang; i++) n = n / 10;
        return n % 10;
    }

    public static void main(String[] args) {
        System.out.println(estPremier(97) + " " + estPremier(91));   // 91 = 7 × 13
        System.out.println(chiffre(7462319, 0) + " " + chiffre(7462319, 4));
    }
}
\`\`\`

> **À pratiquer →** [Nombre premier](exo:nombre-premier) · [Le nombre mystère](exo:nombre-mystere)

## 3. Conditions et \`switch\`

**Intervalles** : une cascade \`if / else if\` teste les cas **dans l'ordre** ; arrivé au 2e test, on sait déjà que le 1er est faux.
\`&&\` (et), \`||\` (ou) et \`!\` (non) combinent les conditions : l'intervalle \`]9, 12]\` s'écrit \`note > 9 && note <= 12\`.

\`\`\`java
if (note < 0 || note > 20) {
    return "Note invalide";         // on élimine d'abord les cas impossibles
} else if (note <= 9) {
    return "Non acquis";
} else if (note <= 12) {            // ici note > 9 est déjà acquis
    return "En cours d'acquisition";
} else {
    return "Acquis";
}
\`\`\`

**\`switch\`** compare une valeur à des constantes. Sans \`break\`, l'exécution « tombe » dans le cas suivant ;
mais un \`return\` quitte la méthode, donc \`case 1: return "janvier";\` n'a pas besoin de \`break\`. \`default\` traite toutes les autres valeurs.

\`\`\`java-run
public class Mois {
    public static String nomMois(int n) {
        switch (n) {
            case 1: return "janvier";
            case 2: return "février";
            case 12: return "décembre";
            default: return "Refusé : " + n;
        }
    }
    public static void main(String[] args) {
        System.out.println(nomMois(2) + " / " + nomMois(13));
        System.out.println("dupont".toUpperCase());    // utile pour la fiche de l'exercice
    }
}
\`\`\`

> **À pratiquer →** [Appréciation d'une note et numéro de mois](exo:appreciation-mois)

## 4. Tableaux à une dimension

\`\`\`java
int[] t = new int[7];                       // 7 cases à 0
int[] valeurs = {1, 0, 3, 4, 2, 9, 5};      // initialisation directe
\`\`\`

- Taille fixe : \`t.length\` (sans parenthèses). Indices de \`0\` à \`length - 1\`, sinon \`ArrayIndexOutOfBoundsException\`.
- Un tableau est un **objet** : une méthode qui le reçoit peut le **modifier** (comme une liste Python).
- Échanger deux cases demande une variable temporaire : \`int tmp = t[i]; t[i] = t[j]; t[j] = tmp;\`

**Trier du plus grand au plus petit** : c'est le tri par sélection du chapitre Python 4, en cherchant le **maximum** au lieu du minimum.

\`\`\`java-run
import java.util.Arrays;

public class Tri {
    public static void main(String[] args) {
        int[] t = {1, 0, 3, 4, 2, 9, 5};
        for (int i = 0; i < t.length - 1; i++) {
            int iMax = i;
            for (int j = i + 1; j < t.length; j++) {
                if (t[j] > t[iMax]) iMax = j;      // indice du plus grand de t[i..]
            }
            int tmp = t[i]; t[i] = t[iMax]; t[iMax] = tmp;
        }
        System.out.println(Arrays.toString(t));
    }
}
\`\`\`

> **À pratiquer →** [Trier {1, 0, 3, 4, 2, 9, 5} du plus grand au plus petit](exo:tri-decroissant)

## 5. Tableaux à deux dimensions : la transposée

\`int[][] m = new int[n][p];\` : \`n\` lignes, \`p\` colonnes ; \`m[i][j]\` = ligne \`i\`, colonne \`j\`.
\`m.length\` = nombre de lignes, \`m[0].length\` = nombre de colonnes.

$({}^tA)_{ij} = A_{ji}$ : la ligne \`i\` de la transposée est la colonne \`i\` de \`A\`. Pour une matrice $n \times p$, la transposée est $p \times n$ :
attention à créer \`new int[p][n]\`, pas \`new int[n][p]\`.

\`\`\`java-run
import java.util.Arrays;

public class Transposee {
    public static void main(String[] args) {
        int[][] a = {{3, 0, 1}, {1, 4, 0}};             // 2 × 3
        int[][] t = new int[a[0].length][a.length];      // 3 × 2
        for (int i = 0; i < a.length; i++) {
            for (int j = 0; j < a[0].length; j++) {
                t[j][i] = a[i][j];
            }
        }
        System.out.println(Arrays.deepToString(t));
    }
}
\`\`\`

> **À pratiquer →** [Transposée d'une matrice](exo:transposee)

## 6. Tableaux à trois dimensions et affichage avec \`StringBuilder\`

\`int[][][] cube = new int[3][3][3];\` : **couches × lignes × colonnes**. On le remplit avec trois boucles imbriquées et un compteur qui augmente à chaque case.

Pour **renvoyer** un affichage sur plusieurs lignes, on assemble le texte dans un \`StringBuilder\` (modifiable, plus efficace que \`+\` en boucle — voir chapitre 4) :
\`sb.append(x)\` ajoute à la fin, \`"\n"\` passe à la ligne, \`sb.toString()\` donne la \`String\` finale.

\`\`\`java-run
public class Cube {
    public static void main(String[] args) {
        int[][][] cube = new int[2][2][2];
        int valeur = 1;
        for (int c = 0; c < 2; c++)
            for (int l = 0; l < 2; l++)
                for (int k = 0; k < 2; k++)
                    cube[c][l][k] = valeur++;

        StringBuilder sb = new StringBuilder();
        for (int c = 0; c < cube.length; c++) {
            sb.append("Couche ").append(c).append(" :\n");
            for (int l = 0; l < cube[c].length; l++) {
                for (int k = 0; k < cube[c][l].length; k++) {
                    if (k > 0) sb.append(" ");       // espace ENTRE les nombres seulement
                    sb.append(cube[c][l][k]);
                }
                sb.append("\n");
            }
        }
        System.out.println(sb.toString().trim());
    }
}
\`\`\`

**À manipuler** : écartez les couches et suivez quel indice change à chaque affectation.

\`\`\`viz
cube
\`\`\`

> **À pratiquer →** [Cube 3 × 3 × 3 incrémental](exo:cube-3d)

## 7. Recherche exhaustive : le nombre mystère (TD 6)

Quand l'espace des solutions est petit (ici les 9 000 000 nombres à 7 chiffres), on peut **tout essayer** :
une méthode \`verifie(n)\` traduit chaque indice de l'énoncé en condition sur les chiffres (section 2), et une boucle renvoie le premier \`n\` qui convient.
Découper ainsi (\`chiffre\` → \`verifie\` → \`trouver\`) permet de tester chaque morceau séparément.

> **À pratiquer →** [Le nombre mystère à sept chiffres](exo:nombre-mystere)
`,
    cheatSheetTable: {
      caption: "Boucles, arithmétique & tableaux",
      headers: ["Écriture", "Effet"],
      rows: [
        ["for (int i = a; i <= b; i += pas)", "boucle avec pas"],
        ["do { ... } while (cond);", "au moins un passage"],
        ["res = res + i + \" \"; ... res.trim()", "construire puis nettoyer une chaîne"],
        ["n % d == 0", "d divise n"],
        ["n % 10 / n / 10", "chiffre des unités / retirer le dernier chiffre"],
        ["for (int d = 2; d * d <= n; d++)", "diviseurs jusqu'à √n"],
        ["note > 9 && note <= 12", "intervalle ]9, 12]"],
        ["switch (n) { case 1: return \"...\"; default: ... }", "choix multiple (return : pas besoin de break)"],
        ["t.length / m.length / m[0].length", "taille / lignes / colonnes"],
        ["int tmp = t[i]; t[i] = t[j]; t[j] = tmp;", "échange de deux cases"],
        ["new int[p][n]", "transposée d'une matrice n × p"],
        ["new int[c][l][k]", "tableau 3D"],
        ["sb.append(x).append(\"\\n\"); sb.toString()", "assembler un texte multiligne"],
        ["Arrays.toString(t) / Arrays.deepToString(m)", "affichage d'un tableau"],
      ],
    },
    memoryNote: md`
**Cube 3 × 3 × 3 rempli de 1 à 27 (TD 6, exercice 3) :**

\`\`\`
couche 0          couche 1          couche 2
 1  2  3          10 11 12          19 20 21
 4  5  6          13 14 15          22 23 24
 7  8  9          16 17 18          25 26 27
cube[c][l][k] = c*9 + l*3 + k + 1
\`\`\`

**Un tableau 2D est un tableau de tableaux :**

\`\`\`
m ───► [ • , • , • ]
         │   │   └──► [2, 5, 1]
         │   └──────► [1, 4, 0]
         └──────────► [3, 0, 1]
\`\`\`

**Pièges :**
- \`for (int i = 0; i <= t.length; i++)\` → dépassement au dernier tour.
- Comparer des chaînes saisies avec \`==\` au lieu de \`equals\` : la boucle « lu et approuvé » ne s'arrête jamais.
- \`switch\` sans \`break\` : tous les cas suivants s'exécutent.
- Intervalle \`]9, 12]\` : \`note > 9 && note <= 12\`.
`,
    interactiveExampleCode: md`
public class Mois {
    public static void main(String[] args) {
        int[] essais = {1, 7, 12, 13, 0};
        for (int n : essais) {
            String nom;
            switch (n) {
                case 1: nom = "janvier"; break;
                case 7: nom = "juillet"; break;
                case 12: nom = "décembre"; break;
                default: nom = "refusé (" + n + " n'est pas entre 1 et 12)";
            }
            System.out.println(n + " -> " + nom);
        }
    }
}
`,
    quickQuiz: [
      {
        question: md`Combien de fois \`Bonjour\` est-il affiché ?
\`\`\`java
int i = 10;
do {
    System.out.println("Bonjour");
    i++;
} while (i < 5);
\`\`\``,
        options: ["0", "1", "5", "Boucle infinie"],
        correctIndex: 1,
        explanation: md`Un \`do-while\` exécute son corps **avant** de tester la condition : au moins 1 passage, puis \`11 < 5\` est faux.`,
      },
      {
        question: md`\`int[][] m = new int[2][3];\` — que valent \`m.length\` et \`m[0].length\` ?`,
        options: ["2 et 3", "3 et 2", "6 et 3", "2 et 2"],
        correctIndex: 0,
        explanation: md`\`m\` est un tableau de 2 lignes, chacune de 3 colonnes.`,
      },
      {
        question: md`Quelle condition traduit l'intervalle **]12, 15]** ?`,
        options: ["note >= 12 && note <= 15", "note > 12 && note <= 15", "note > 12 || note <= 15", "note > 12 && note < 15"],
        correctIndex: 1,
        explanation: md`Crochet ouvert en 12 (exclu : \`>\`), fermé en 15 (inclus : \`<=\`), et les deux conditions doivent être vraies (\`&&\`).`,
      },
    ],
  },
  exercises: [
    {
      id: "comptage-for-dowhile",
      title: "Comptage par pas de 1, 2 puis 5 (for et do-while)",
      difficulty: "Facile",
      isPaperModeAvailable: true,
      tags: ["for", "do-while", "TD4"],
      descriptionMarkdown: md`
TD 4, exercices 1 et 4. Dans la classe \`Comptage\` :

1. \`compter(int debut, int fin, int pas)\` renvoie la chaîne des nombres de \`debut\` à \`fin\` (inclus) avec le pas donné, séparés par un espace, avec une boucle **for** ;
2. \`compterDoWhile(int debut, int fin, int pas)\` fait la même chose avec une boucle **do-while**.

\`\`\`java
Comptage.compter(1, 10, 2)          // "1 3 5 7 9"
Comptage.compter(5, 1, 1)           // ""    (aucun tour)
Comptage.compterDoWhile(5, 1, 1)    // "5"   (au moins un tour !)
\`\`\`
`,
      constraints: ["Pas d'espace en fin de chaîne.", "Le pas est strictement positif."],
      hints: ["Ajouter un espace **avant** chaque nombre sauf le premier, ou utiliser `trim()` à la fin.", "`StringBuilder` ou concaténation `res = res + i + \" \"`."],
      starterCode: md`
public class Comptage {

    public static String compter(int debut, int fin, int pas) {
        return "";
    }

    public static String compterDoWhile(int debut, int fin, int pas) {
        return "";
    }
}
`,
      solutionCode: md`
public class Comptage {

    public static String compter(int debut, int fin, int pas) {
        String res = "";
        for (int i = debut; i <= fin; i += pas) {
            res = res + i + " ";
        }
        return res.trim();
    }

    public static String compterDoWhile(int debut, int fin, int pas) {
        String res = "";
        int i = debut;
        do {
            res = res + i + " ";
            i += pas;
        } while (i <= fin);
        return res.trim();
    }
}
`,
      testCases: [
        T("Comptage.compter(1, 10, 2)", "1 3 5 7 9"),
        T("Comptage.compter(0, 20, 5)", "0 5 10 15 20"),
        T("Comptage.compterDoWhile(1, 4, 1)", "1 2 3 4"),
        H("Comptage.compter(5, 1, 1)", "", "debut > fin : aucun tour"),
        H("Comptage.compterDoWhile(5, 1, 1)", "5", "do-while : au moins un tour"),
        H("Comptage.compter(3, 3, 5)", "3"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`Donnez l'affichage exact de chaque boucle.`,
          code: md`
for (int i = 2; i < 12; i += 3) System.out.print(i + " ");
System.out.println();
int k = 8;
while (k < 5) { System.out.print(k + " "); k++; }
System.out.println("fin while");
k = 8;
do { System.out.print(k + " "); k++; } while (k < 5);
`,
          questions: [
            { question: "Affichage de la boucle for ?", answer: "2 5 8 11" },
            { question: "Combien de tours fait le while ?", answer: "0" },
            { question: "Affichage du do-while ?", answer: "8" },
          ],
          steps: [
            { explanation: "i = 2, 5, 8, 11 puis 14 (14 < 12 faux) : 4 tours." },
            { explanation: "`while` teste d'abord : 8 < 5 est faux, aucun tour." },
            { explanation: "`do-while` exécute le corps puis teste : affiche 8, puis 9 < 5 est faux." },
          ],
        },
      ],
    },
    {
      id: "nombre-premier",
      title: "Nombre premier",
      difficulty: "Facile",
      isPaperModeAvailable: false,
      tags: ["boucle", "modulo", "TD4", "TD5"],
      descriptionMarkdown: md`
TD 4 exercice 2 et TD 5 exercice 2. Dans la classe \`Premier\` :

1. \`estPremier(int n)\` : un nombre est premier s'il est \`>= 2\` et n'est divisible **que par 1 et par lui-même** (aucun diviseur entre 2 et \`n - 1\`) ;
2. \`plusPetitDiviseur(int n)\` : le plus petit diviseur de \`n\` supérieur ou égal à 2 (pour \`n >= 2\`).
`,
      constraints: ["Optimisation bonus : il suffit de tester les diviseurs jusqu'à $\\sqrt{n}$ (`d * d <= n`)."],
      hints: ["`n % d == 0` signifie « d divise n ».", "Sortir dès qu'un diviseur est trouvé (`return false`)."],
      starterCode: md`
public class Premier {

    public static boolean estPremier(int n) {
        return false;
    }

    public static int plusPetitDiviseur(int n) {
        return 0;
    }
}
`,
      solutionCode: md`
public class Premier {

    public static boolean estPremier(int n) {
        if (n < 2) {
            return false;
        }
        for (int d = 2; d * d <= n; d++) {
            if (n % d == 0) {
                return false;
            }
        }
        return true;
    }

    public static int plusPetitDiviseur(int n) {
        for (int d = 2; d * d <= n; d++) {
            if (n % d == 0) {
                return d;
            }
        }
        return n;
    }
}
`,
      testCases: [
        T("Premier.estPremier(7)", "true"),
        T("Premier.estPremier(12)", "false"),
        T("Premier.plusPetitDiviseur(35)", "5"),
        H("Premier.estPremier(1)", "false"),
        H("Premier.estPremier(2)", "true"),
        H("Premier.estPremier(0)", "false"),
        H("Premier.estPremier(-7)", "false"),
        H("Premier.estPremier(999983)", "true", "grand nombre premier (√n suffit)"),
        H("Premier.plusPetitDiviseur(13)", "13"),
      ],
    },
    {
      id: "appreciation-mois",
      title: "Appréciation d'une note et numéro de mois (switch)",
      difficulty: "Facile",
      isPaperModeAvailable: true,
      tags: ["if/else", "switch", "TD5"],
      descriptionMarkdown: md`
TD 5, exercices 3 et 4.

1. \`Releve.appreciation(double note)\` renvoie :
   - \`[0, 9]\` → \`"Non acquis"\` ; \`]9, 12]\` → \`"En cours d'acquisition"\` ; \`]12, 15]\` → \`"Acquis à renforcer"\` ; \`]15, 20]\` → \`"Acquis"\` ;
   - toute autre valeur → \`"Note invalide"\`.
2. \`Releve.fiche(String nom, String prenom, double note)\` renvoie \`"DUPONT Marie : 13.5 → Acquis à renforcer"\` (nom en majuscules).
3. \`Releve.nomMois(int n)\` renvoie le nom du mois en minuscules avec un **switch** (\`1\` → \`"janvier"\`), et pour tout autre nombre :
   \`"Refusé : 13 n'est pas compris entre 1 et 12"\`.
`,
      constraints: ["Utiliser un `switch` pour les mois."],
      hints: ["Tester d'abord `note < 0 || note > 20`.", "`nom.toUpperCase()`", "`default:` pour les numéros refusés."],
      starterCode: md`
public class Releve {

    public static String appreciation(double note) {
        return "";
    }

    public static String fiche(String nom, String prenom, double note) {
        return "";
    }

    public static String nomMois(int n) {
        return "";
    }
}
`,
      solutionCode: md`
public class Releve {

    public static String appreciation(double note) {
        if (note < 0 || note > 20) {
            return "Note invalide";
        } else if (note <= 9) {
            return "Non acquis";
        } else if (note <= 12) {
            return "En cours d'acquisition";
        } else if (note <= 15) {
            return "Acquis à renforcer";
        } else {
            return "Acquis";
        }
    }

    public static String fiche(String nom, String prenom, double note) {
        return nom.toUpperCase() + " " + prenom + " : " + note + " → " + appreciation(note);
    }

    public static String nomMois(int n) {
        switch (n) {
            case 1: return "janvier";
            case 2: return "février";
            case 3: return "mars";
            case 4: return "avril";
            case 5: return "mai";
            case 6: return "juin";
            case 7: return "juillet";
            case 8: return "août";
            case 9: return "septembre";
            case 10: return "octobre";
            case 11: return "novembre";
            case 12: return "décembre";
            default: return "Refusé : " + n + " n'est pas compris entre 1 et 12";
        }
    }
}
`,
      testCases: [
        T("Releve.appreciation(13.5)", "Acquis à renforcer"),
        T('Releve.fiche("Dupont", "Marie", 13.5)', "DUPONT Marie : 13.5 → Acquis à renforcer"),
        T("Releve.nomMois(8)", "août"),
        T("Releve.nomMois(13)", "Refusé : 13 n'est pas compris entre 1 et 12"),
        H("Releve.appreciation(9)", "Non acquis", "borne 9 incluse"),
        H("Releve.appreciation(9.5)", "En cours d'acquisition"),
        H("Releve.appreciation(12)", "En cours d'acquisition"),
        H("Releve.appreciation(15)", "Acquis à renforcer"),
        H("Releve.appreciation(20)", "Acquis"),
        H("Releve.appreciation(21)", "Note invalide"),
        H("Releve.nomMois(0)", "Refusé : 0 n'est pas compris entre 1 et 12"),
      ],
      paperTasks: [
        {
          kind: "debug",
          prompt: md`Ce \`switch\` oublie les \`break\`. Qu'affiche \`afficher(11)\` ?`,
          code: md`
static void afficher(int n) {
    switch (n) {
        case 11: System.out.print("novembre ");
        case 12: System.out.print("décembre ");
        default: System.out.print("refusé");
    }
}
`,
          questions: [
            { question: "Affichage de `afficher(11)` ?", answer: "novembre décembre refusé" },
            { question: "Affichage de `afficher(3)` ?", answer: "refusé" },
          ],
          steps: [
            { explanation: "`case 11` correspond : on affiche « novembre », puis, **sans break**, l'exécution continue dans `case 12` et `default` (fall-through)." },
            { explanation: "Pour 3, aucun `case` : seul `default` s'exécute. Correction : ajouter `break;` à la fin de chaque cas (ou `return`)." },
          ],
        },
      ],
    },
    {
      id: "tri-decroissant",
      title: "Trier {1, 0, 3, 4, 2, 9, 5} du plus grand au plus petit",
      difficulty: "Facile",
      isPaperModeAvailable: false,
      tags: ["tableaux", "tri", "TD6"],
      descriptionMarkdown: md`
TD 6, exercice 1. Écrire \`Tableaux.trierDecroissant(int[] t)\` qui trie le tableau **en place** du plus grand au plus petit et le renvoie,
**sans** \`Arrays.sort\` (implémentez un tri par sélection ou à bulles).

\`\`\`java
Tableaux.trierDecroissant(new int[]{1, 0, 3, 4, 2, 9, 5})   // [9, 5, 4, 3, 2, 1, 0]
\`\`\`
`,
      constraints: ["Pas de `Arrays.sort`.", "Tri en place (le tableau passé est modifié)."],
      hints: ["Tri par sélection : pour chaque `i`, chercher l'indice du **maximum** entre `i` et la fin, puis échanger.", "Échange : `int tmp = t[i]; t[i] = t[iMax]; t[iMax] = tmp;`"],
      starterCode: md`
public class Tableaux {

    public static int[] trierDecroissant(int[] t) {
        return t;
    }
}
`,
      solutionCode: md`
public class Tableaux {

    public static int[] trierDecroissant(int[] t) {
        for (int i = 0; i < t.length - 1; i++) {
            int iMax = i;
            for (int j = i + 1; j < t.length; j++) {
                if (t[j] > t[iMax]) {
                    iMax = j;
                }
            }
            int tmp = t[i];
            t[i] = t[iMax];
            t[iMax] = tmp;
        }
        return t;
    }
}
`,
      testCases: [
        T("Tableaux.trierDecroissant(new int[]{1, 0, 3, 4, 2, 9, 5})", "[9, 5, 4, 3, 2, 1, 0]"),
        T("Tableaux.trierDecroissant(new int[]{2, 2, 7})", "[7, 2, 2]"),
        H("Tableaux.trierDecroissant(new int[]{})", "[]"),
        H("Tableaux.trierDecroissant(new int[]{-3, 10, -50})", "[10, -3, -50]"),
        H("int[] t = {1, 2, 3}; Tableaux.trierDecroissant(t); return t;", "[3, 2, 1]", "tri en place"),
      ],
    },
    {
      id: "transposee",
      title: "Transposée d'une matrice",
      difficulty: "Moyen",
      isPaperModeAvailable: true,
      tags: ["tableaux 2D", "TD6"],
      descriptionMarkdown: md`
TD 6, exercice 2. Écrire \`Matrice.transposee(int[][] a)\` qui renvoie une **nouvelle** matrice, transposée de \`a\` (qui n'est pas modifiée). La matrice peut ne pas être carrée.

\`\`\`
    3 0 1              3 1 2
A = 1 4 0     →  ᵗA =  0 4 5
    2 5 1              1 0 1
\`\`\`
`,
      constraints: ["Si `a` a `n` lignes et `p` colonnes, la transposée a `p` lignes et `n` colonnes."],
      hints: ["`int[][] t = new int[a[0].length][a.length];`", "`t[j][i] = a[i][j];` dans une double boucle."],
      starterCode: md`
public class Matrice {

    public static int[][] transposee(int[][] a) {
        return a;
    }
}
`,
      solutionCode: md`
public class Matrice {

    public static int[][] transposee(int[][] a) {
        int n = a.length;
        int p = a[0].length;
        int[][] t = new int[p][n];
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < p; j++) {
                t[j][i] = a[i][j];
            }
        }
        return t;
    }
}
`,
      testCases: [
        T("Matrice.transposee(new int[][]{{3, 0, 1}, {1, 4, 0}, {2, 5, 1}})", "[[3, 1, 2], [0, 4, 5], [1, 0, 1]]"),
        T("Matrice.transposee(new int[][]{{1, 2, 3}, {4, 5, 6}})", "[[1, 4], [2, 5], [3, 6]]", false, "matrice 2 × 3"),
        H("Matrice.transposee(new int[][]{{7}})", "[[7]]"),
        H("int[][] a = {{1, 2}, {3, 4}}; Matrice.transposee(a); return a;", "[[1, 2], [3, 4]]", "a n'est pas modifiée"),
        H("Matrice.transposee(new int[][]{{1}, {2}, {3}})", "[[1, 2, 3]]"),
      ],
      paperTasks: [
        {
          kind: "debug",
          prompt: md`Cette version « en place » est fausse pour une matrice carrée. Que renvoie-t-elle pour \`{{1, 2}, {3, 4}}\` ?`,
          code: md`
static int[][] transposeeEnPlace(int[][] a) {
    for (int i = 0; i < a.length; i++) {
        for (int j = 0; j < a.length; j++) {
            int tmp = a[i][j];
            a[i][j] = a[j][i];
            a[j][i] = tmp;
        }
    }
    return a;
}
`,
          questions: [
            { question: "Résultat pour {{1, 2}, {3, 4}} ?", answer: "[[1, 2], [3, 4]]", accepted: ["{{1, 2}, {3, 4}}", "{{1,2},{3,4}}"] },
            { question: "Quelle borne de départ faut-il pour `j` ?", answer: "i + 1", accepted: ["i+1", "j = i + 1"] },
          ],
          steps: [
            { explanation: "Pour (i=0, j=1) on échange a[0][1] et a[1][0] : `{{1, 3}, {2, 4}}`." },
            { explanation: "Puis pour (i=1, j=0) on **ré-échange** les mêmes cases : retour à `{{1, 2}, {3, 4}}`. Chaque paire est échangée deux fois." },
            { explanation: "Correction : ne parcourir que le triangle supérieur, `for (int j = i + 1; ...)`." },
          ],
        },
      ],
    },
    {
      id: "cube-3d",
      title: "Cube 3 × 3 × 3 incrémental",
      difficulty: "Moyen",
      isPaperModeAvailable: false,
      tags: ["tableaux 3D", "TD6"],
      descriptionMarkdown: md`
TD 6, exercice 3. Écrire dans la classe \`Cube\` :

1. \`creer(int n)\` : crée un cube de \`n\` couches, \`n\` lignes et \`n\` colonnes, rempli à partir de **1** en incrémentant de 1 (couche par couche, ligne par ligne) ;
2. \`afficher(int[][][] cube)\` : renvoie le texte du cube — pour chaque couche, une ligne \`Couche k :\` puis chaque ligne de valeurs séparées par un espace. Lignes séparées par \`\n\`, sans saut de ligne final.

\`\`\`
Cube.afficher(Cube.creer(2)) :
Couche 0 :
1 2
3 4
Couche 1 :
5 6
7 8
\`\`\`
`,
      constraints: ["Trois boucles imbriquées.", "Un compteur unique `valeur` qui démarre à 1."],
      hints: ["`int[][][] cube = new int[n][n][n];`", "Construire le texte avec un `StringBuilder` puis retirer le dernier `\\n` (ou `trim()`)."],
      starterCode: md`
public class Cube {

    public static int[][][] creer(int n) {
        return new int[n][n][n];
    }

    public static String afficher(int[][][] cube) {
        return "";
    }

    public static void main(String[] args) {
        System.out.println(afficher(creer(3)));
    }
}
`,
      solutionCode: md`
public class Cube {

    public static int[][][] creer(int n) {
        int[][][] cube = new int[n][n][n];
        int valeur = 1;
        for (int c = 0; c < n; c++) {
            for (int l = 0; l < n; l++) {
                for (int k = 0; k < n; k++) {
                    cube[c][l][k] = valeur;
                    valeur++;
                }
            }
        }
        return cube;
    }

    public static String afficher(int[][][] cube) {
        StringBuilder sb = new StringBuilder();
        for (int c = 0; c < cube.length; c++) {
            sb.append("Couche ").append(c).append(" :\n");
            for (int l = 0; l < cube[c].length; l++) {
                for (int k = 0; k < cube[c][l].length; k++) {
                    if (k > 0) {
                        sb.append(" ");
                    }
                    sb.append(cube[c][l][k]);
                }
                sb.append("\n");
            }
        }
        return sb.toString().trim();
    }

    public static void main(String[] args) {
        System.out.println(afficher(creer(3)));
    }
}
`,
      testCases: [
        T("Cube.creer(2)", "[[[1, 2], [3, 4]], [[5, 6], [7, 8]]]"),
        T("Cube.creer(3)[2][1][0]", "22"),
        T("Cube.afficher(Cube.creer(2))", "Couche 0 :\n1 2\n3 4\nCouche 1 :\n5 6\n7 8", false, "Cube.afficher(Cube.creer(2))"),
        H("Cube.creer(3)[0][0][0] + Cube.creer(3)[2][2][2]", "28"),
        H("Cube.creer(1)", "[[[1]]]"),
        H("Cube.creer(4)[3][3][3]", "64"),
      ],
    },
    {
      id: "nombre-mystere",
      title: "Le nombre mystère à sept chiffres",
      difficulty: "Type Annale",
      isPaperModeAvailable: true,
      tags: ["modulo", "division entière", "boucle", "TD6"],
      descriptionMarkdown: md`
TD 6, exercice 4. *Mon nombre a sept chiffres :*
- son chiffre des **unités** est le plus grand chiffre qui existe ;
- son chiffre des **dizaines** est 1 ;
- son chiffre des **unités de mille** est le double de celui des dizaines, mais aussi la moitié de celui des **centaines de mille** ;
- son chiffre des **dizaines de mille** est 6 ;
- son chiffre des **centaines** est la moitié de celui des dizaines de mille ;
- son chiffre des **millions** est le complément à 10 de son chiffre des centaines.

Dans la classe \`Mystere\` :
1. \`chiffre(int n, int rang)\` : le chiffre de rang \`rang\` (0 = unités, 1 = dizaines…) — utiliser \`/\` et \`%\` ;
2. \`verifie(int n)\` : \`true\` si \`n\` respecte **toutes** les conditions ;
3. \`trouver()\` : parcourt les nombres à sept chiffres et renvoie le nombre mystère.
`,
      constraints: ["`trouver` doit utiliser `verifie` (recherche exhaustive).", "Chiffre de rang r : `(n / 10^r) % 10`."],
      hints: ["`(n / (int) Math.pow(10, rang)) % 10`, ou une boucle qui divise par 10 `rang` fois.", "Sept chiffres : de 1 000 000 à 9 999 999."],
      starterCode: md`
public class Mystere {

    public static int chiffre(int n, int rang) {
        return 0;
    }

    public static boolean verifie(int n) {
        return false;
    }

    public static int trouver() {
        return -1;
    }
}
`,
      solutionCode: md`
public class Mystere {

    public static int chiffre(int n, int rang) {
        for (int i = 0; i < rang; i++) {
            n = n / 10;
        }
        return n % 10;
    }

    public static boolean verifie(int n) {
        if (n < 1000000 || n > 9999999) {
            return false;
        }
        int unites = chiffre(n, 0);
        int dizaines = chiffre(n, 1);
        int centaines = chiffre(n, 2);
        int milliers = chiffre(n, 3);
        int dizainesMille = chiffre(n, 4);
        int centainesMille = chiffre(n, 5);
        int millions = chiffre(n, 6);
        return unites == 9
            && dizaines == 1
            && milliers == 2 * dizaines
            && 2 * milliers == centainesMille
            && dizainesMille == 6
            && 2 * centaines == dizainesMille
            && millions == 10 - centaines;
    }

    public static int trouver() {
        for (int n = 1000000; n <= 9999999; n++) {
            if (verifie(n)) {
                return n;
            }
        }
        return -1;
    }
}
`,
      testCases: [
        T("Mystere.chiffre(7462319, 2)", "3"),
        T("Mystere.verifie(7462319)", "true"),
        T("Mystere.trouver()", "7462319"),
        H("Mystere.verifie(7462318)", "false"),
        H("Mystere.verifie(462319)", "false", "six chiffres"),
        H("Mystere.chiffre(7462319, 6)", "7"),
        H("Mystere.chiffre(5, 0)", "5"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`Résolvez l'énigme **à la main**, chiffre par chiffre.`,
          code: md`
rang :   6   5   4   3   2   1   0
         M  CM  DM   M   C   D   U
         ?   ?   ?   ?   ?   ?   ?
`,
          questions: [
            { question: "Chiffre des unités de mille ?", answer: "2" },
            { question: "Chiffre des centaines ?", answer: "3" },
            { question: "Le nombre mystère ?", answer: "7462319", accepted: ["7 462 319"] },
          ],
          steps: [
            { explanation: "Unités = 9 (plus grand chiffre) ; dizaines = 1.", memory: "_ _ _ _ _ 1 9" },
            { explanation: "Unités de mille = 2 × 1 = 2, et c'est la moitié des centaines de mille → centaines de mille = 4.", memory: "_ 4 _ 2 _ 1 9" },
            { explanation: "Dizaines de mille = 6 ; centaines = 6 / 2 = 3.", memory: "_ 4 6 2 3 1 9" },
            { explanation: "Millions = 10 − 3 = 7.", memory: "7 4 6 2 3 1 9   →   7 462 319" },
          ],
        },
      ],
    },
  ],
};

export default mod;
