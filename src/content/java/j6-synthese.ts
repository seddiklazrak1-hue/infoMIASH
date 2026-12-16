import type { Module } from "../../lib/types.ts";
import { H, md, T } from "../md.ts";

const mod: Module = {
  id: "java-synthese-annales",
  language: "java",
  chapterNumber: 6,
  title: "Synthèse : défis type annales",
  tagline: "Crible d'Ératosthène, nombres complexes (forme algébrique / géométrique), parseur de relevés de notes : tout le semestre en trois sujets.",
  lesson: {
    summaryMarkdown: md`
Un sujet de POO niveau 1 combine presque toujours **un algorithme sur tableau**, **une classe complète** et **du traitement de texte**.
Ce chapitre donne les outils propres à chacun des trois défis de l'arène ; le reste (classes, \`ArrayList\`, \`split\`…) vient des chapitres précédents.

## 1. Le crible d'Ératosthène

Pour obtenir **tous** les nombres premiers inférieurs à \`n\`, tester chaque nombre par divisions (chapitre 3) est lent. Le crible procède à l'inverse :
on **barre les multiples**.

1. un tableau \`boolean[] barre = new boolean[n]\` (toutes les cases valent \`false\` au départ) ;
2. pour \`i\` à partir de 2, tant que \`i * i < n\` : si \`i\` n'est pas barré, il est premier → barrer \`i*i\`, \`i*i + i\`, \`i*i + 2i\`… ;
3. à la fin, les indices \`≥ 2\` non barrés sont les nombres premiers.

\`\`\`java-run
import java.util.ArrayList;

public class Crible {
    public static void main(String[] args) {
        int n = 30;
        boolean[] barre = new boolean[n];
        for (int i = 2; i * i < n; i++) {
            if (!barre[i]) {
                for (int m = i * i; m < n; m += i) barre[m] = true;
            }
        }
        ArrayList<Integer> premiers = new ArrayList<>();
        for (int i = 2; i < n; i++) {
            if (!barre[i]) premiers.add(i);        // autoboxing int → Integer
        }
        System.out.println(premiers + " : " + premiers.size() + " nombres");
    }
}
\`\`\`

- On commence à \`i * i\` : un multiple plus petit \`k × i\` (avec \`k < i\`) a déjà été barré par un facteur plus petit.
- On s'arrête quand \`i * i ≥ n\` : tout nombre composé \`< n\` a un facteur \`≤ √n\`.
- Petites valeurs : pour \`n ≤ 2\` il n'y a aucun premier ; \`new boolean[0]\` est valide mais il faut renvoyer une liste vide.

> **À pratiquer →** [Crible d'Ératosthène](exo:crible-eratosthene)

## 2. Une classe complète : les nombres complexes

**Les maths utiles.** \`z = a + bi\` (forme **algébrique**) s'écrit aussi \`(r, θ)\` (forme **géométrique**) :
$r = \sqrt{a^2 + b^2}$ (le module) et $\theta$ = l'angle, donné par \`Math.atan2(b, a)\` (en radians, dans $]-\pi, \pi]$).
Dans l'autre sens : $a = r \cos\theta$, $b = r \sin\theta$.

\`\`\`java-run
import java.util.Locale;

public class Demo {
    public static void main(String[] args) {
        double a = 3, b = 4;
        double r = Math.sqrt(a * a + b * b);
        double theta = Math.atan2(b, a);
        System.out.println(String.format(Locale.US, "(%.2f, %.2f)", r, theta));   // 2 décimales
        System.out.println(String.format("(%.2f, %.2f)", r, theta));              // virgule en France !
        System.out.println(r * Math.cos(theta) + " ; " + r * Math.sin(theta));     // retour (≈ 3 ; 4)
    }
}
\`\`\`

**Plusieurs constructeurs.** Une classe peut avoir plusieurs constructeurs avec des paramètres différents (**surcharge**) :
\`NombreComplexe(double reel, double imaginaire)\` et \`NombreComplexe(String polaire)\`. Le second **analyse** le texte \`"(2.0, 0.5)"\` :

\`\`\`java-run
public class Lecture {
    public static void main(String[] args) {
        String s = " (2.0, 0.5) ".trim();
        String interieur = s.substring(1, s.length() - 1);   // retire "(" et ")"
        String[] parties = interieur.split(",");             // ["2.0", " 0.5"]
        double r = Double.parseDouble(parties[0].trim());
        double theta = Double.parseDouble(parties[1].trim());
        System.out.println(r + " / " + theta);
    }
}
\`\`\`

(Variante : un constructeur peut en appeler un autre avec \`this(...)\` en **première** instruction, comme \`super(...)\`.)

**Une opération qui renvoie un nouvel objet.** \`add(NombreComplexe autre)\` ne modifie pas l'objet courant : elle **renvoie** \`new NombreComplexe(...)\`.
Dans la classe, on a le droit de lire \`autre.reel\` même s'il est \`private\` (l'accès est réglé **par classe**, pas par objet).

**\`toString\` avec un signe.** Si la partie imaginaire est négative, on affiche \`" - " + (-imaginaire)\` pour obtenir \`"4.0 - 2.0i"\` et non \`"4.0 + -2.0i"\`.

> **À pratiquer →** [Classe NombreComplexe](exo:nombre-complexe)

## 3. Analyser un fichier de relevés

\`\`\`java-run
import java.util.TreeMap;

public class Demo {
    public static void main(String[] args) {
        String ligne = "UFR27:L2:INFO:POO:CC:15/20:2";
        String[] champs = ligne.split(":");          // 7 cases, indices 0 à 6
        String matiere = champs[3];
        String[] note = champs[5].split("/");        // ["15", "20"]
        double sur20 = Double.parseDouble(note[0]) / Double.parseDouble(note[1]) * 20;
        int coef = Integer.parseInt(champs[6]);

        TreeMap<String, Double> sommes = new TreeMap<>();      // clés triées
        sommes.put(matiere, sommes.getOrDefault(matiere, 0.0) + sur20 * coef);
        System.out.println(matiere + " " + sur20 + " coef " + coef + " -> " + sommes);
    }
}
\`\`\`

- **Ignorer** les lignes vides et les commentaires : \`if (l.isEmpty() || l.startsWith("#")) continue;\` après un \`trim()\`.
- **Ramener sur 20** en \`double\` : \`15 / 20\` entre deux \`int\` vaut \`0\` (division entière).
- **Moyenne pondérée** : $\frac{\sum note \times coef}{\sum coef}$ — on cumule **deux** maps (sommes pondérées et sommes des coefficients) puis on divise matière par matière.
- \`TreeMap\` garde les matières **triées par clé**, ce qui donne un affichage stable.

> **À pratiquer →** [Parseur de relevés de notes](exo:parseur-releves)
`,
    cheatSheetTable: {
      caption: "Boîte à outils des annales",
      headers: ["Écriture", "Rôle"],
      rows: [
        ["boolean[] t = new boolean[n];", "tableau initialisé à false"],
        ["for (int m = i * i; m < n; m += i)", "multiples de i à partir de i²"],
        ["Math.sqrt(x), Math.atan2(y, x)", "module, argument d'un complexe"],
        ["Math.cos(t), Math.sin(t)", "polaire → algébrique"],
        ["String.format(Locale.US, \"%.2f\", x)", "arrondi d'affichage à 2 décimales, avec un point"],
        ["s.substring(1, s.length() - 1)", "retirer le premier et le dernier caractère"],
        ["s.split(\":\") / s.split(\",\")", "découper selon un séparateur"],
        ["s.trim().isEmpty() / s.startsWith(\"#\")", "ligne vide ? commentaire ?"],
        ["Integer.parseInt(s) / Double.parseDouble(s)", "texte → nombre"],
        ["new TreeMap<>()", "dictionnaire trié par clé"],
        ["m.getOrDefault(k, 0.0) + x", "cumuler dans une map"],
        ["return new NombreComplexe(...);", "opération qui renvoie un nouvel objet"],
      ],
    },
    memoryNote: md`
**Crible d'Ératosthène pour n = 20** (\`X\` = barré) :

\`\`\`
indice  : 0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19
départ  : X X . . . . . . . . .  .  .  .  .  .  .  .  .  .
i = 2   :         X   X   X   X     X     X     X     X        (4, 6, 8 … 18)
i = 3   :                   X            X                     (9, 15 ; 6, 12, 18 déjà barrés)
i = 4   : 4·4 = 16 ≥ 20 ? non, mais 4 est barré → on saute ; i = 5 : 25 ≥ 20 → fin
restent : 2 3 5 7 11 13 17 19
\`\`\`

**Pièges classiques :**
- \`split(".")\` ou \`split("|")\` : ce sont des expressions régulières → écrire \`split("\\.")\`.
- Division entière : \`15 / 20\` vaut \`0\` ; convertir en \`double\` **avant** de diviser.
- Moyenne pondérée : \`Σ(note × coef) / Σ coef\`, pas la moyenne des notes.
- \`String.format("%.2f", …)\` dépend de la langue du système : préciser \`Locale.US\`.
`,
    interactiveExampleCode: md`
public class Demo {
    public static void main(String[] args) {
        double a = 3, b = 4;
        double r = Math.sqrt(a * a + b * b);
        double theta = Math.atan2(b, a);
        System.out.println("module = " + r);
        System.out.println(String.format(java.util.Locale.US, "(%.2f, %.2f)", r, theta));
        System.out.println("retour : " + r * Math.cos(theta) + " ; " + r * Math.sin(theta));
    }
}
`,
    quickQuiz: [
      {
        question: md`Dans le crible, pourquoi peut-on commencer à barrer les multiples de \`i\` à partir de \`i * i\` ?`,
        options: [
          "Par convention",
          "Les multiples plus petits ont déjà été barrés par un facteur plus petit",
          "Pour éviter un dépassement de capacité",
          "Parce que i * i est premier",
        ],
        correctIndex: 1,
        explanation: md`Un multiple \`k·i\` avec \`k < i\` a un facteur premier plus petit que \`i\` : il a déjà été barré.`,
      },
      {
        question: md`Que vaut \`"15/20".split("/")[0]\` divisé par \`20\` si on écrit \`Integer.parseInt(...) / 20\` ?`,
        options: ["0.75", "0", "1", "Erreur de compilation"],
        correctIndex: 1,
        explanation: md`\`15 / 20\` est une **division entière** entre deux \`int\` : \`0\`. Il faut \`Double.parseDouble\` ou un cast.`,
      },
      {
        question: md`Quelle est la forme géométrique \`(r, θ)\` de \`3 + 4i\` (2 décimales) ?`,
        options: ["(5.00, 0.93)", "(7.00, 0.75)", "(5.00, 53.13)", "(25.00, 0.93)"],
        correctIndex: 0,
        explanation: md`\`r = √(9 + 16) = 5\` et \`θ = atan2(4, 3) ≈ 0,93\` radian.`,
      },
    ],
  },
  exercises: [
    {
      id: "crible-eratosthene",
      title: "Crible d'Ératosthène",
      difficulty: "Moyen",
      isPaperModeAvailable: true,
      tags: ["tableaux", "boolean[]", "ArrayList", "annale"],
      descriptionMarkdown: md`
Écrire \`Crible.premiers(int n)\` qui renvoie, dans une \`ArrayList<Integer>\` **croissante**, tous les nombres premiers **strictement inférieurs** à \`n\`, avec la méthode d'Ératosthène :

1. un tableau \`boolean[] barre\` de taille \`n\` ;
2. pour chaque \`i\` à partir de 2 tant que \`i * i < n\` : si \`i\` n'est pas barré, barrer \`i*i, i*i + i, i*i + 2i, …\` ;
3. les indices \`≥ 2\` non barrés sont premiers.

Ajouter \`Crible.compter(int n)\` (nombre de premiers \`< n\`).
`,
      constraints: ["Ne pas tester chaque nombre par division (pas de `estPremier` naïf).", "`n` peut valoir 0, 1 ou 2 : renvoyer une liste vide."],
      hints: ["`for (int m = i * i; m < n; m += i) barre[m] = true;`", "Attention aux petites valeurs de `n` : `new boolean[0]` est valide."],
      starterCode: md`
import java.util.ArrayList;

public class Crible {

    public static ArrayList<Integer> premiers(int n) {
        ArrayList<Integer> res = new ArrayList<>();
        return res;
    }

    public static int compter(int n) {
        return 0;
    }

    public static void main(String[] args) {
        System.out.println(premiers(20));
    }
}
`,
      solutionCode: md`
import java.util.ArrayList;

public class Crible {

    public static ArrayList<Integer> premiers(int n) {
        ArrayList<Integer> res = new ArrayList<>();
        if (n < 3) {
            return res;
        }
        boolean[] barre = new boolean[n];
        for (int i = 2; i * i < n; i++) {
            if (!barre[i]) {
                for (int m = i * i; m < n; m += i) {
                    barre[m] = true;
                }
            }
        }
        for (int i = 2; i < n; i++) {
            if (!barre[i]) {
                res.add(i);
            }
        }
        return res;
    }

    public static int compter(int n) {
        return premiers(n).size();
    }

    public static void main(String[] args) {
        System.out.println(premiers(20));
    }
}
`,
      testCases: [
        T("Crible.premiers(20)", "[2, 3, 5, 7, 11, 13, 17, 19]"),
        T("Crible.premiers(2)", "[]", false, "aucun premier < 2"),
        H("Crible.premiers(3)", "[2]"),
        H("Crible.premiers(0)", "[]"),
        H("Crible.compter(100)", "25"),
        H("Crible.compter(100000)", "9592", "performance"),
        H("Crible.premiers(50).get(14)", "47"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`Déroulez le crible à la main pour \`n = 30\`.`,
          code: md`
boolean[] barre = new boolean[30];
for (int i = 2; i * i < 30; i++) {
    if (!barre[i]) {
        for (int m = i * i; m < 30; m += i) barre[m] = true;
    }
}
`,
          questions: [
            { question: "Quelles valeurs de i exécutent la boucle interne (séparées par des virgules) ?", answer: "2,3,5", accepted: ["2, 3, 5"] },
            { question: "Premier nombre barré quand i = 5 ?", answer: "25" },
            { question: "Combien de nombres premiers < 30 ?", answer: "10" },
          ],
          steps: [
            { explanation: "La boucle externe s'arrête quand `i * i ≥ 30`, donc `i` va de 2 à 5. `i = 4` est déjà barré (multiple de 2) : pas de boucle interne.", memory: "i = 2 → barre 4, 6, 8, …, 28\ni = 3 → barre 9, 12, 15, …, 27\ni = 4 → déjà barré, on saute\ni = 5 → barre 25 (puis 30 ≥ 30 : stop)" },
            { explanation: "Restent : 2, 3, 5, 7, 11, 13, 17, 19, 23, 29 → **10** nombres premiers." },
          ],
        },
      ],
    },
    {
      id: "nombre-complexe",
      title: "Classe NombreComplexe",
      difficulty: "Type Annale",
      isPaperModeAvailable: false,
      tags: ["classe", "constructeurs", "surcharge", "Math", "annale"],
      descriptionMarkdown: md`
Écrire la classe \`NombreComplexe\` (attributs \`private double reel, imaginaire\`) :

- \`NombreComplexe(double reel, double imaginaire)\` ;
- \`NombreComplexe(String polaire)\` : reçoit la forme géométrique \`"(r, θ)"\`, par exemple \`"(2.0, 0.0)"\`, et calcule \`reel = r·cos θ\`, \`imaginaire = r·sin θ\` ;
- \`getReel()\`, \`getImaginaire()\`, \`module()\` (= \`√(a² + b²)\`) ;
- \`getGeometricForm()\` → \`"(r, θ)"\` avec 2 décimales : \`new NombreComplexe(3, 4).getGeometricForm()\` vaut \`"(5.00, 0.93)"\` (\`θ = Math.atan2(b, a)\`) ;
- \`add(NombreComplexe autre)\` → un **nouveau** complexe (l'objet courant n'est pas modifié) ;
- \`toString()\` → \`"3.0 + 4.0i"\`, ou \`"4.0 - 2.0i"\` si la partie imaginaire est négative.
`,
      constraints: ["Utiliser `String.format(Locale.US, \"(%.2f, %.2f)\", r, theta)`.", "Le constructeur polaire réutilise l'autre constructeur ou affecte directement les attributs."],
      hints: [
        "Pour lire `\"(2.0, 0.5)\"` : retirer les parenthèses avec `substring(1, s.length() - 1)`, puis `split(\",\")` et `trim()`.",
        "Partie imaginaire négative : afficher `\" - \" + (-imaginaire) + \"i\"`.",
      ],
      starterCode: md`
import java.util.Locale;

public class NombreComplexe {

}
`,
      solutionCode: md`
import java.util.Locale;

public class NombreComplexe {
    private double reel;
    private double imaginaire;

    public NombreComplexe(double reel, double imaginaire) {
        this.reel = reel;
        this.imaginaire = imaginaire;
    }

    public NombreComplexe(String polaire) {
        String interieur = polaire.trim();
        interieur = interieur.substring(1, interieur.length() - 1);
        String[] parties = interieur.split(",");
        double r = Double.parseDouble(parties[0].trim());
        double theta = Double.parseDouble(parties[1].trim());
        this.reel = r * Math.cos(theta);
        this.imaginaire = r * Math.sin(theta);
    }

    public double getReel() {
        return reel;
    }

    public double getImaginaire() {
        return imaginaire;
    }

    public double module() {
        return Math.sqrt(reel * reel + imaginaire * imaginaire);
    }

    public String getGeometricForm() {
        double theta = Math.atan2(imaginaire, reel);
        return String.format(Locale.US, "(%.2f, %.2f)", module(), theta);
    }

    public NombreComplexe add(NombreComplexe autre) {
        return new NombreComplexe(reel + autre.reel, imaginaire + autre.imaginaire);
    }

    @Override
    public String toString() {
        if (imaginaire < 0) {
            return reel + " - " + (-imaginaire) + "i";
        }
        return reel + " + " + imaginaire + "i";
    }

    public static void main(String[] args) {
        NombreComplexe z = new NombreComplexe(3, 4);
        System.out.println(z + " = " + z.getGeometricForm());
        System.out.println(z.add(new NombreComplexe(1, -6)));
    }
}
`,
      testCases: [
        T("new NombreComplexe(3, 4).toString()", "3.0 + 4.0i"),
        T("new NombreComplexe(3, 4).getGeometricForm()", "(5.00, 0.93)"),
        T("new NombreComplexe(3, 4).add(new NombreComplexe(1, -6)).toString()", "4.0 - 2.0i", false, "add + signe négatif"),
        H("new NombreComplexe(3, 4).module()", "5.0"),
        H('new NombreComplexe("(2.0, 0.0)").toString()', "2.0 + 0.0i", "constructeur polaire"),
        H('NombreComplexe z = new NombreComplexe("(2, 1.5707963267948966)"); return Math.round(z.getImaginaire() * 1000) / 1000.0;', "2.0", "θ = π/2"),
        H("NombreComplexe a = new NombreComplexe(1, 1); a.add(new NombreComplexe(5, 5)); return a.toString();", "1.0 + 1.0i", "add ne modifie pas l'objet"),
        H("new NombreComplexe(-1, 0).getGeometricForm()", "(1.00, 3.14)"),
      ],
    },
    {
      id: "parseur-releves",
      title: "Parseur de relevés de notes",
      difficulty: "Type Annale",
      isPaperModeAvailable: true,
      tags: ["split", "parseInt", "TreeMap", "moyenne pondérée", "annale"],
      descriptionMarkdown: md`
Un fichier de relevés contient des lignes au format :

\`\`\`
# UFR:niveau:filière:matière:type:note/barème:coefficient
UFR27:L2:INFO:POO:CC:10/20:3
UFR27:L2:INFO:POO:EXAM:30/40:2
UFR27:L2:INFO:BDD:CC:8/10:1
\`\`\`

Écrire \`Releves.moyennes(String[] lignes)\` qui renvoie une \`TreeMap<String, Double>\` associant à chaque **matière** sa **moyenne pondérée sur 20** :

- les lignes vides et celles qui commencent par \`#\` sont ignorées ;
- chaque note est **ramenée sur 20** (\`30/40\` → \`15.0\`) ;
- moyenne = \`Σ(note × coef) / Σ(coef)\`.

Sur l'exemple : \`POO = (10×3 + 15×2) / 5 = 12.0\`, \`BDD = 16.0\`.

Ajouter \`Releves.lireNote(String champ)\` (\`"30/40"\` → \`15.0\`), utile pour tester.
`,
      constraints: ["Pas de division entière.", "Le résultat est trié par matière (TreeMap)."],
      hints: [
        "Deux maps : `TreeMap<String, Double> sommes` (Σ note×coef) et `TreeMap<String, Integer> coefs` (Σ coef).",
        "`String[] c = ligne.split(\":\");` → matière `c[3]`, note `c[5]`, coefficient `c[6]`.",
      ],
      starterCode: md`
import java.util.TreeMap;

public class Releves {

    public static double lireNote(String champ) {
        return 0;
    }

    public static TreeMap<String, Double> moyennes(String[] lignes) {
        TreeMap<String, Double> res = new TreeMap<>();
        return res;
    }
}
`,
      solutionCode: md`
import java.util.TreeMap;

public class Releves {

    public static double lireNote(String champ) {
        String[] p = champ.split("/");
        double note = Double.parseDouble(p[0].trim());
        double bareme = Double.parseDouble(p[1].trim());
        return note / bareme * 20;
    }

    public static TreeMap<String, Double> moyennes(String[] lignes) {
        TreeMap<String, Double> sommes = new TreeMap<>();
        TreeMap<String, Integer> coefs = new TreeMap<>();
        for (String ligne : lignes) {
            String l = ligne.trim();
            if (l.isEmpty() || l.startsWith("#")) {
                continue;
            }
            String[] c = l.split(":");
            String matiere = c[3];
            double note = lireNote(c[5]);
            int coef = Integer.parseInt(c[6].trim());
            sommes.put(matiere, sommes.getOrDefault(matiere, 0.0) + note * coef);
            coefs.put(matiere, coefs.getOrDefault(matiere, 0) + coef);
        }
        TreeMap<String, Double> res = new TreeMap<>();
        for (String m : sommes.keySet()) {
            res.put(m, sommes.get(m) / coefs.get(m));
        }
        return res;
    }

    public static void main(String[] args) {
        String[] lignes = {
            "# UFR:niveau:filière:matière:type:note/barème:coefficient",
            "UFR27:L2:INFO:POO:CC:10/20:3",
            "UFR27:L2:INFO:POO:EXAM:30/40:2",
            "UFR27:L2:INFO:BDD:CC:8/10:1",
        };
        System.out.println(moyennes(lignes));
    }
}
`,
      testCases: [
        T('Releves.moyennes(new String[]{"# commentaire", "UFR27:L2:INFO:POO:CC:10/20:3", "UFR27:L2:INFO:POO:EXAM:30/40:2", "UFR27:L2:INFO:BDD:CC:8/10:1"})', "{BDD=16.0, POO=12.0}", false, "exemple de l'énoncé"),
        T('Releves.lireNote("30/40")', "15.0"),
        H('Releves.moyennes(new String[]{"", "   ", "#x:y"})', "{}", "seulement des lignes ignorées"),
        H('Releves.lireNote("7/10")', "14.0"),
        H('Releves.moyennes(new String[]{"U:L2:I:ALGO:CC:13/20:1", "U:L2:I:ALGO:EXAM:14/20:2", "U:L2:I:ANGLAIS:CC:17/20:1"})', "{ALGO=13.666667, ANGLAIS=17.0}", "pondération"),
        H('Releves.moyennes(new String[]{"U:L2:I:POO:CC:15/20:1"}).get("POO")', "15.0"),
      ],
      paperTasks: [
        {
          kind: "debug",
          prompt: md`Ce code compile mais renvoie \`{POO=0.0}\` pour la ligne \`"U:L2:I:POO:CC:15/20:1"\`. Trouvez l'erreur.`,
          code: md`
String[] c = ligne.split(":");
String[] p = c[5].split("/");
int note = Integer.parseInt(p[0]);
int bareme = Integer.parseInt(p[1]);
double sur20 = note / bareme * 20;
`,
          questions: [
            { question: "Que vaut note / bareme ici ?", answer: "0" },
            { question: "Comment s'appelle ce type de division ?", answer: "division entière", accepted: ["division entiere", "entière", "entiere"] },
          ],
          steps: [
            { explanation: "`note` et `bareme` sont des `int` : `15 / 20` est une **division entière** qui vaut `0`, puis `0 * 20 = 0`. La conversion en `double` n'arrive qu'à l'affectation, trop tard.", memory: "note = 15, bareme = 20\n15 / 20  →  0      (int)\n0 * 20   →  0      (int)\nsur20    =  0.0    (converti en double)" },
            { explanation: "Correction : `double sur20 = (double) note / bareme * 20;` ou lire directement avec `Double.parseDouble`." },
          ],
        },
      ],
    },
  ],
};

export default mod;
