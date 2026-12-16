import type { Module } from "../../lib/types.ts";
import { H, md, T } from "../md.ts";

const mod: Module = {
  id: "java-bases",
  language: "java",
  chapterNumber: 1,
  title: "Bases du langage Java & règles d'écriture",
  tagline: "TD 1 à TD 5 : JVM et bytecode, structure d'un programme, identificateurs, Scanner, opérateurs composés, ++i / i++, ternaire.",
  lesson: {
    summaryMarkdown: md`
Ce chapitre couvre les TD 1 à 5 « bases » : la structure d'un programme Java, les méthodes \`static\`, les types et conversions,
les opérateurs du TD 4 et les règles d'écriture des identificateurs. Les trois exercices de l'arène reprennent les sections 3 à 6.

## 1. Questions de cours (TD 1)

- **Programmation procédurale** : le programme est une suite de **fonctions** qui agissent sur des données séparées (vos scripts Python du S3).
- **Programmation orientée objet (POO)** : le programme est organisé en **classes** qui regroupent **données (attributs)** et **comportements (méthodes)** ; on manipule des **objets** (chapitre 2).
- \`javac Programme.java\` compile le source en **bytecode** (\`Programme.class\`), indépendant de la machine ; la **JVM** l'exécute (\`java Programme\`) sur n'importe quel système.

Ces points sont évalués dans le check-up en bas de page.

## 2. Structure d'un programme

\`\`\`java-run
/**
 * Commentaire Javadoc : documente la classe.
 */
public class Programme {            // le fichier doit s'appeler Programme.java
    // commentaire sur une ligne
    public static void main(String[] args) {   // point d'entrée
        int x = 3;                              // déclaration : type puis nom
        int y = 3 * x * x + 2 * x + 8;          /* commentaire multiligne */
        System.out.println("Y = " + y);         // String + int → concaténation
    }
}
\`\`\`

Chaque instruction finit par \`;\`, chaque bloc est entre \`{ }\`, et **toute variable doit être déclarée avec son type** avant d'être utilisée.

## 3. Écrire ses propres méthodes \`static\`

Une méthode \`static\` est l'équivalent d'une fonction Python. Sa **signature** donne le type de retour, le nom et les paramètres typés :

\`\`\`java-run
public class Fonction {

    public static int calculY(int x) {          // renvoie un int, reçoit un int
        return 3 * x * x + 2 * x + 8;
    }

    public static String phrase(int x) {        // une méthode peut en appeler une autre
        return "Y = " + calculY(x);
    }

    public static void main(String[] args) {
        System.out.println(calculY(3));          // dans la même classe : nom seul
        System.out.println(Fonction.phrase(-1)); // depuis ailleurs : Classe.methode(...)
    }
}
\`\`\`

- \`void\` = ne renvoie rien ; sinon **toutes** les branches doivent se terminer par un \`return\` du bon type.
- Les tests de l'arène appellent vos méthodes sous la forme \`Fonction.calculY(3)\` : gardez exactement les noms de l'énoncé.

## 4. Types, conversions et lecture au clavier

| Primitif | Classe « enveloppe » | Conversion depuis un texte |
|---|---|---|
| \`int\` | \`Integer\` | \`Integer.parseInt("42")\` |
| \`double\` | \`Double\` | \`Double.parseDouble("3.5")\` |
| \`boolean\` | \`Boolean\` | \`Boolean.parseBoolean("true")\` |
| \`char\` | \`Character\` | \`"abc".charAt(0)\` |

Dans l'autre sens, \`"" + x\` ou \`String.valueOf(x)\` donne le texte. Cast explicite : \`(int) 3.9\` vaut \`3\`.
Division entière : \`7 / 2\` vaut \`3\`, mais \`7 / 2.0\` vaut \`3.5\`.

**Scanner** lit des valeurs dans un flux : le clavier (\`System.in\`) ou… une chaîne, ce qui permet de tester sans clavier.

\`\`\`java-run
import java.util.Scanner;

public class Lecture {
    public static void main(String[] args) {
        Scanner sc = new Scanner("3 12");      // au TD : new Scanner(System.in)
        int x = sc.nextInt();                  // lit 3
        int y = sc.nextInt();                  // lit 12
        System.out.println(x + y);             // 15
        System.out.println(Integer.parseInt("40") + 2);
    }
}
\`\`\`

> **À pratiquer →** [Fonction Y = 3x² + 2x + 8 (avec Scanner)](exo:fonction-y)

## 5. Opérateurs composés, incrémentation, ternaire (TD 4, 1re partie)

- \`x += y\` ⇔ \`x = x + y\` (de même \`-=\`, \`*=\`, \`/=\`, \`%=\`). L'affectation est une **expression** qui a une valeur :
  \`n = p = q = 5\` et \`n += p += q\` s'évaluent **de droite à gauche**.
- \`n = ++i\` : on **incrémente puis** on utilise. \`n = i++\` : on **utilise puis** on incrémente.
- \`variable = (condition) ? valeurSiVrai : valeurSiFaux;\` — et seule la branche choisie est évaluée :
  dans \`q = n < p ? n++ : p++;\`, une seule des deux variables est incrémentée.

\`\`\`java-run
public class Incrementation {
    public static void main(String[] args) {
        int i = 0, n;
        n = ++i;
        System.out.println("A : i = " + i + " n = " + n);   // 1 1
        i = 0;
        n = i++;
        System.out.println("B : i = " + i + " n = " + n);   // 1 0

        int a = 10, b = 20, q;
        q = a < b ? a++ : b++;                               // seule a++ s'exécute
        System.out.println(a + " " + b + " " + q);           // 11 20 10
    }
}
\`\`\`

**Renvoyer plusieurs valeurs.** Une méthode ne renvoie qu'une valeur ; pour en rendre trois (\`n\`, \`p\`, \`q\` après les calculs), on renvoie un **tableau** :
\`return new int[]{n, p, q};\` (les tableaux sont détaillés au chapitre 3).

> **À pratiquer →** [Opérateurs composés, incrémentation et ternaire](exo:operateurs-ternaire)

## 6. Identificateurs valides (TD 3)

Un identificateur (nom de variable, de méthode, de classe) :
- commence par une **lettre**, \`_\` ou \`$\` (jamais un chiffre) ;
- continue avec lettres, chiffres, \`_\` ou \`$\` (**pas** d'espace, de \`-\`, de \`.\`…) ;
- n'est **pas un mot réservé** (\`class\`, \`int\`, \`public\`, \`new\`…) ni \`true\`, \`false\`, \`null\` ; \`_\` seul est interdit ;
- est **sensible à la casse** : \`Nom\` ≠ \`nom\`. Conventions : \`maVariable\`, \`MaClasse\`, \`MA_CONSTANTE\`.

**Vérifier ces règles en Java** demande de parcourir une chaîne caractère par caractère et de comparer des chaînes :

\`\`\`java-run
public class Analyse {
    public static void main(String[] args) {
        String id = "2emeEssai";
        System.out.println(id.isEmpty());                              // chaîne vide ?
        char premier = id.charAt(0);                                   // 1er caractère
        System.out.println(Character.isJavaIdentifierStart(premier));  // false : un chiffre
        for (int i = 1; i < id.length(); i++) {                        // les suivants
            System.out.print(Character.isJavaIdentifierPart(id.charAt(i)) ? "ok " : "NON ");
        }
        System.out.println();

        String[] reserves = {"class", "int", "new"};
        for (String mot : reserves) {                // parcours d'un tableau de String
            if (mot.equals("int")) {                 // equals compare le CONTENU (pas ==)
                System.out.println("int est réservé");
            }
        }
    }
}
\`\`\`

> **À pratiquer →** [Identificateurs valides en Java](exo:identificateurs)
`,
    cheatSheetTable: {
      caption: "Mémo syntaxe Java (niveau 1)",
      headers: ["Écriture", "Signification"],
      rows: [
        ["public static void main(String[] args)", "point d'entrée du programme"],
        ["public static int f(int x) { return ...; }", "méthode (fonction) qui renvoie un int"],
        ["Classe.methode(args)", "appel d'une méthode static depuis une autre classe"],
        ["System.out.println(x) / print(x)", "affichage avec / sans retour à la ligne"],
        ["int, double, boolean, char", "types primitifs (minuscule)"],
        ["String, Integer, Scanner", "classes (majuscule)"],
        ["Integer.parseInt(s) / Double.parseDouble(s)", "texte → nombre"],
        ["new Scanner(\"3\").nextInt()", "lire un entier (ici dans une chaîne)"],
        ["String.valueOf(x) / \"\" + x", "nombre → texte"],
        ["(int) 3.9", "cast : 3"],
        ["x += y   x %= y", "opérateurs composés"],
        ["n = ++i   /   n = i++", "pré / post-incrémentation"],
        ["c ? a : b", "opérateur ternaire"],
        ["return new int[]{a, b, c};", "renvoyer plusieurs entiers"],
        ["s.charAt(i) / s.length() / s.isEmpty()", "caractère i / longueur / vide ?"],
        ["Character.isJavaIdentifierStart(c)", "c peut-il commencer un identificateur ?"],
        ["a.equals(b)", "comparer le contenu de deux String"],
      ],
    },
    memoryNote: md`
**Trace de \`n = p = q = 5; n += p += q;\` (TD 4, exercice 1)** — l'affectation se lit de **droite à gauche** :

\`\`\`
n = p = q = 5   →   q = 5, puis p = q (5), puis n = p (5)
n += p += q     →   p += q  : p = 5 + 5 = 10   (vaut 10)
                    n += 10 : n = 5 + 10 = 15
Affichage : A: n= 15  p= 10  q= 5
\`\`\`

**Pré vs post :**

\`\`\`
i = 0;  n = ++i;   →  i = 1, n = 1      (incrémente PUIS lit)
i = 0;  n = i++;   →  n = 0, i = 1      (lit PUIS incrémente)
\`\`\`

**Pièges :**
- Une variable doit être **déclarée** avant d'être utilisée (\`q = ...\` sans \`int q\` → erreur de compilation).
- \`7 / 2 == 3\` (division entière entre deux \`int\`).
- \`String\` avec un S majuscule ; \`string\` n'existe pas.
- Le nom du fichier = nom de la classe \`public\`, casse comprise.
`,
    interactiveExampleCode: md`
import java.util.Scanner;

public class Fonction {
    public static void main(String[] args) {
        Scanner sc = new Scanner("3");   // remplacez par new Scanner(System.in) dans votre IDE
        int x = sc.nextInt();
        int y = 3 * x * x + 2 * x + 8;
        System.out.println("Pour X = " + x + ", Y = " + y);

        int n, p, q;
        n = p = q = 5;
        n += p += q;
        System.out.println("A: n= " + n + "  p= " + p + "  q= " + q);
    }
}
`,
    quickQuiz: [
      {
        question: md`Que produit la commande \`javac Voiture.java\` ?`,
        options: ["Un exécutable natif Voiture.exe", "Un fichier de bytecode Voiture.class", "Elle lance le programme", "Un fichier Javadoc"],
        correctIndex: 1,
        explanation: md`\`javac\` compile en **bytecode** (\`.class\`), exécuté ensuite par la **JVM** avec \`java Voiture\`.`,
      },
      {
        question: md`Après \`int i = 5; int n = i++;\`, que valent \`i\` et \`n\` ?`,
        options: ["i = 5, n = 5", "i = 6, n = 6", "i = 6, n = 5", "i = 5, n = 6"],
        correctIndex: 2,
        explanation: md`Post-incrémentation : \`n\` reçoit l'**ancienne** valeur (5), puis \`i\` passe à 6.`,
      },
      {
        question: md`Lequel de ces identificateurs est **valide** en Java ?`,
        options: ["2emeNote", "nom-prenom", "$prix_HT", "class"],
        correctIndex: 2,
        explanation: md`\`$\` et \`_\` sont autorisés. Un identificateur ne commence pas par un chiffre, ne contient pas de \`-\`, et \`class\` est un mot réservé.`,
      },
    ],
  },
  exercises: [
    {
      id: "fonction-y",
      title: "Fonction Y = 3x² + 2x + 8 (avec Scanner)",
      difficulty: "Facile",
      isPaperModeAvailable: true,
      tags: ["main", "Scanner", "conversions", "TD2", "TD5"],
      descriptionMarkdown: md`
TD 2 exercice 2 et TD 5 exercice 1. Dans la classe \`Fonction\` :

1. \`public static int calculY(int x)\` renvoie $Y = 3x^2 + 2x + 8$ ;
2. \`public static String lireEtCalculer(String saisie)\` lit un entier dans \`saisie\` avec un **Scanner** (\`new Scanner(saisie)\`), et renvoie \`"Y = ..."\` ;
3. \`public static int depuisTexte(String nombre)\` convertit le texte en entier avec \`Integer.parseInt\` puis renvoie \`calculY\`.

Un \`main\` affiche le résultat pour $X = 3$ (fixé, comme au TD 2).
`,
      constraints: ["Ne pas utiliser `Math.pow` pour un carré : `x * x` suffit.", "`depuisTexte(\"abc\")` lève `NumberFormatException`."],
      hints: ["`Scanner sc = new Scanner(saisie); int x = sc.nextInt();`", "Concaténation : `\"Y = \" + calculY(x)`."],
      starterCode: md`
import java.util.Scanner;

public class Fonction {

    public static int calculY(int x) {
        return 0;
    }

    public static String lireEtCalculer(String saisie) {
        return "";
    }

    public static int depuisTexte(String nombre) {
        return 0;
    }

    public static void main(String[] args) {
        System.out.println("Y = " + calculY(3));
    }
}
`,
      solutionCode: md`
import java.util.Scanner;

public class Fonction {

    public static int calculY(int x) {
        return 3 * x * x + 2 * x + 8;
    }

    public static String lireEtCalculer(String saisie) {
        Scanner sc = new Scanner(saisie);
        int x = sc.nextInt();
        return "Y = " + calculY(x);
    }

    public static int depuisTexte(String nombre) {
        return calculY(Integer.parseInt(nombre));
    }

    public static void main(String[] args) {
        System.out.println("Y = " + calculY(3));
    }
}
`,
      testCases: [
        T("Fonction.calculY(3)", "41"),
        T('Fonction.lireEtCalculer("3")', "Y = 41"),
        T('Fonction.depuisTexte("0")', "8"),
        H("Fonction.calculY(-2)", "16"),
        H('Fonction.lireEtCalculer("  10 ")', "Y = 328"),
        H('Fonction.depuisTexte("abc")', "throws NumberFormatException"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`Calculez à la main, sans compilateur.`,
          code: md`
int x = 3;
int y = 3 * x * x + 2 * x + 8;
double z = y / 2;
double w = y / 2.0;
`,
          questions: [
            { question: "Valeur de `y` ?", answer: "41" },
            { question: "Valeur de `z` ?", answer: "20.0" },
            { question: "Valeur de `w` ?", answer: "20.5" },
          ],
          steps: [
            { explanation: "Priorités : `*` avant `+`. 3·3·3 = 27, 2·3 = 6, 27 + 6 + 8 = 41.", memory: "x = 3   y = 41" },
            { explanation: "`y / 2` : deux `int` → **division entière** = 20, puis conversion en double : 20.0.", memory: "z = 20.0" },
            { explanation: "`y / 2.0` : un opérande double → division réelle.", memory: "w = 20.5" },
          ],
        },
      ],
    },
    {
      id: "operateurs-ternaire",
      title: "Opérateurs composés, incrémentation et ternaire",
      difficulty: "Moyen",
      isPaperModeAvailable: true,
      tags: ["opérateurs", "++", "ternaire", "TD4"],
      descriptionMarkdown: md`
TD 4, première partie. Le code de l'exercice 3 **ne compile pas** :

\`\`\`java
int i, j, n;
i = 3; n = i++;
System.out.println("A : i = " + i + " n = " + n);
q = n < p ? n++ : p++;
System.out.println(": n= " + n + "  p= " + p + "  q= " + q);
\`\`\`

Dans la classe \`Condition\`, écrire \`public static int[] ternaire(int n, int p)\` qui exécute **exactement** l'instruction
\`q = n < p ? n++ : p++;\` (avec \`q\` correctement déclaré) et renvoie le tableau \`{n, p, q}\` **après** l'instruction.

Puis \`public static int[] composes(int n, int p, int q)\` qui exécute \`n += p += q;\` et renvoie \`{n, p, q}\`.
`,
      constraints: ["Utiliser réellement les opérateurs `++`, `?:` et `+=` (c'est le sujet !)."],
      hints: ["Déclarer `int q;` puis recopier l'instruction.", "`return new int[]{n, p, q};`"],
      starterCode: md`
public class Condition {

    public static int[] ternaire(int n, int p) {
        // q = n < p ? n++ : p++;
        return new int[]{n, p, 0};
    }

    public static int[] composes(int n, int p, int q) {
        return new int[]{n, p, q};
    }
}
`,
      solutionCode: md`
public class Condition {

    public static int[] ternaire(int n, int p) {
        int q;
        q = n < p ? n++ : p++;
        return new int[]{n, p, q};
    }

    public static int[] composes(int n, int p, int q) {
        n += p += q;
        return new int[]{n, p, q};
    }
}
`,
      testCases: [
        T("Condition.ternaire(4, 5)", "[5, 5, 4]"),
        T("Condition.composes(5, 5, 5)", "[15, 10, 5]"),
        H("Condition.ternaire(6, 5)", "[6, 6, 5]"),
        H("Condition.ternaire(5, 5)", "[5, 6, 5]", "égalité : la condition n < p est fausse"),
        H("Condition.composes(1, 2, 3)", "[6, 5, 3]"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`TD 4, exercices 1 et 2 — **quel est le résultat** de chaque affichage ?`,
          code: md`
int n = 10, p = 5, q = 10;
n = p = q = 5;
n += p += q;
System.out.println("A: n= " + n + "  p= " + p + "  q= " + q);

int i = 0;
int m = ++i;
System.out.println("B : i = " + i + " m = " + m);
i = 0;
m = i++;
System.out.println("C : i = " + i + " m = " + m);
`,
          questions: [
            { question: "Affichage A ?", answer: "A: n= 15  p= 10  q= 5", accepted: ["n=15 p=10 q=5", "15 10 5"] },
            { question: "Affichage B ?", answer: "B : i = 1 m = 1", accepted: ["i=1 m=1", "1 1"] },
            { question: "Affichage C ?", answer: "C : i = 1 m = 0", accepted: ["i=1 m=0", "1 0"] },
          ],
          steps: [
            { explanation: "`n = p = q = 5` : affectations de droite à gauche, les trois valent 5.", memory: "n = 5   p = 5   q = 5" },
            { explanation: "`p += q` est évalué d'abord : p = 10 (et l'expression vaut 10). Puis `n += 10` : n = 15.", memory: "n = 15   p = 10   q = 5" },
            { explanation: "`++i` : i passe à 1 puis m reçoit 1.", memory: "i = 1   m = 1" },
            { explanation: "`i++` : m reçoit l'ancienne valeur 0, puis i passe à 1.", memory: "i = 1   m = 0" },
          ],
        },
        {
          kind: "debug",
          prompt: md`TD 4 exercice 3 — pourquoi ce code ne compile-t-il pas ? Que vaudraient \`i\` et \`n\` après la ligne 3 ?`,
          code: md`
public class Condition {
    public static void main(String[] args) {
        int i, j, n;
        i = 3; n = i++;
        System.out.println("A : i = " + i + " n = " + n);
        q = n < p ? n++ : p++;
        System.out.println(": n= " + n + "  p= " + p + "  q= " + q);
    }
}
`,
          questions: [
            { question: "Quelles variables ne sont pas déclarées ? (séparées par une virgule)", answer: "p, q", accepted: ["q, p", "p,q", "q,p", "p et q", "q et p"] },
            { question: "Valeur affichée pour i (ligne 5) ?", answer: "4" },
            { question: "Valeur affichée pour n (ligne 5) ?", answer: "3" },
          ],
          steps: [
            { explanation: "Ligne 6 : `q` et `p` sont utilisées sans avoir été déclarées (ni initialisées) → `cannot find symbol`. `j` est déclarée mais jamais utilisée (ce n'est pas une erreur)." },
            { explanation: "Ligne 4 : `n = i++` → n reçoit 3, puis i passe à 4.", memory: "i = 4   n = 3" },
            { explanation: "Correction : `int p = 5, q;` par exemple. Alors `n < p` (3 < 5) est vrai → `q = n++` : q = 3 puis n = 4.", memory: "n = 4   p = 5   q = 3" },
          ],
        },
      ],
    },
    {
      id: "identificateurs",
      title: "Identificateurs valides en Java",
      difficulty: "Moyen",
      isPaperModeAvailable: true,
      tags: ["règles d'écriture", "String", "char", "TD3"],
      descriptionMarkdown: md`
TD 3, exercice 1. Écrire \`public static boolean estValide(String id)\` dans la classe \`Identificateurs\` qui dit si \`id\` est un identificateur Java valide :

- non vide, premier caractère = lettre, \`_\` ou \`$\` (\`Character.isJavaIdentifierStart\`) ;
- caractères suivants = lettres, chiffres, \`_\` ou \`$\` (\`Character.isJavaIdentifierPart\`) ;
- ni un **mot réservé** (liste fournie dans le squelette), ni \`true\`, \`false\`, \`null\`, ni \`_\` seul.

\`\`\`java
Identificateurs.estValide("maVariable")   // true
Identificateurs.estValide("2emeNote")     // false
Identificateurs.estValide("class")        // false
\`\`\`
`,
      constraints: ["Parcourir la chaîne avec `charAt(i)`.", "Comparer des chaînes avec `equals`, jamais `==`."],
      hints: ["Commencer par les cas d'arrêt : `id == null || id.isEmpty()`.", "Parcourir le tableau `RESERVES` et tester `RESERVES[k].equals(id)`."],
      starterCode: md`
public class Identificateurs {

    static final String[] RESERVES = {
        "abstract", "assert", "boolean", "break", "byte", "case", "catch", "char", "class", "const",
        "continue", "default", "do", "double", "else", "enum", "extends", "final", "finally", "float",
        "for", "goto", "if", "implements", "import", "instanceof", "int", "interface", "long", "native",
        "new", "package", "private", "protected", "public", "return", "short", "static", "strictfp",
        "super", "switch", "synchronized", "this", "throw", "throws", "transient", "try", "void",
        "volatile", "while", "true", "false", "null", "_"
    };

    public static boolean estValide(String id) {
        return false;
    }
}
`,
      solutionCode: md`
public class Identificateurs {

    static final String[] RESERVES = {
        "abstract", "assert", "boolean", "break", "byte", "case", "catch", "char", "class", "const",
        "continue", "default", "do", "double", "else", "enum", "extends", "final", "finally", "float",
        "for", "goto", "if", "implements", "import", "instanceof", "int", "interface", "long", "native",
        "new", "package", "private", "protected", "public", "return", "short", "static", "strictfp",
        "super", "switch", "synchronized", "this", "throw", "throws", "transient", "try", "void",
        "volatile", "while", "true", "false", "null", "_"
    };

    public static boolean estValide(String id) {
        if (id == null || id.isEmpty()) {
            return false;
        }
        if (!Character.isJavaIdentifierStart(id.charAt(0))) {
            return false;
        }
        for (int i = 1; i < id.length(); i++) {
            if (!Character.isJavaIdentifierPart(id.charAt(i))) {
                return false;
            }
        }
        for (String mot : RESERVES) {
            if (mot.equals(id)) {
                return false;
            }
        }
        return true;
    }
}
`,
      testCases: [
        T('Identificateurs.estValide("maVariable")', "true"),
        T('Identificateurs.estValide("2emeNote")', "false"),
        T('Identificateurs.estValide("class")', "false"),
        T('Identificateurs.estValide("$prix_HT")', "true"),
        H('Identificateurs.estValide("nom-prenom")', "false"),
        H('Identificateurs.estValide("mot clé")', "false"),
        H('Identificateurs.estValide("élève2")', "true", "les lettres accentuées sont des lettres"),
        H('Identificateurs.estValide("_")', "false"),
        H('Identificateurs.estValide("")', "false"),
        H('Identificateurs.estValide("Class")', "true", "sensible à la casse"),
        H('Identificateurs.estValide("null")', "false"),
      ],
      paperTasks: [
        {
          kind: "debug",
          prompt: md`Pour chaque identificateur, répondez **valide** ou **invalide**.`,
          code: md`
int nbEtudiants;
double 1erPrix;
String nom_complet;
boolean est-majeur;
int static;
char $c;
`,
          questions: [
            { question: "`1erPrix` ?", answer: "invalide" },
            { question: "`nom_complet` ?", answer: "valide" },
            { question: "`est-majeur` ?", answer: "invalide" },
            { question: "`static` ?", answer: "invalide" },
            { question: "`$c` ?", answer: "valide" },
          ],
          steps: [
            { explanation: "`1erPrix` commence par un chiffre → invalide." },
            { explanation: "`nom_complet` : lettres et `_` → valide. `est-majeur` : le `-` est l'opérateur moins → invalide." },
            { explanation: "`static` est un mot réservé → invalide. `$c` : `$` est autorisé en tête → valide (mais déconseillé par convention)." },
          ],
        },
      ],
    },
  ],
};

export default mod;
