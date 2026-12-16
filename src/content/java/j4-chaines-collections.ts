import type { Module } from "../../lib/types.ts";
import { H, md, T } from "../md.ts";

const mod: Module = {
  id: "java-chaines-collections",
  language: "java",
  chapterNumber: 4,
  title: "Chaînes de caractères & collections (ArrayList, HashMap)",
  tagline: "String et StringBuilder, tableau vs ArrayList, HashMap — les exercices des TD Python refaits en Java.",
  lesson: {
    summaryMarkdown: md`
Ce chapitre traduit en Java ce que vous savez faire en Python avec les chaînes, les listes et les dictionnaires :
\`String\` et \`StringBuilder\`, \`ArrayList\`, \`HashMap\`. Les quatre exercices de l'arène reprennent les sections 1 à 4.

## 1. La classe \`String\` et la comparaison de chaînes

Une \`String\` est **immuable** (comme en Python) : chaque méthode renvoie une **nouvelle** chaîne.

| Méthode | Exemple | Résultat |
|---|---|---|
| \`length()\` | \`"POO".length()\` | \`3\` |
| \`charAt(i)\` | \`"POO".charAt(0)\` | \`'P'\` |
| \`substring(d, f)\` / \`substring(d)\` | \`"Bonjour".substring(0, 3)\` | \`"Bon"\` (f exclu) / jusqu'à la fin |
| \`trim()\` | \`"  ok "\` | \`"ok"\` |
| \`toUpperCase()\` / \`toLowerCase()\` | \`"Oui".toLowerCase()\` | \`"oui"\` |
| \`replace(a, b)\` | \`"a b c".replace(" ", "")\` | \`"abc"\` |
| \`equals\` / \`equalsIgnoreCase\` | \`"Oui".equalsIgnoreCase("oui")\` | \`true\` |
| \`compareTo\` | \`"Ana".compareTo("Bob")\` | négatif : \`"Ana"\` vient **avant** |

**Jamais \`==\` pour comparer le contenu de deux chaînes** : \`==\` compare les références (voir « Schéma mémoire »).

**Une boucle à double condition (TD 4, « lu et approuvé »).** On avance tant qu'il **reste** des saisies **et** que la saisie courante n'est pas la bonne.
L'ordre compte : \`&&\` n'évalue la 2e condition que si la 1re est vraie, donc \`saisies[i]\` n'est jamais lu hors du tableau.

\`\`\`java-run
public class Saisie {
    public static void main(String[] args) {
        String[] saisies = {"ok", "Lu et approuve", "  lu et approuvé "};
        int i = 0;
        while (i < saisies.length && !saisies[i].trim().equalsIgnoreCase("lu et approuvé")) {
            i++;
        }
        System.out.println(i < saisies.length ? "accepté à l'essai " + (i + 1) : "jamais accepté");
    }
}
\`\`\`

> **À pratiquer →** [Écrire « lu et approuvé » pour sortir](exo:lu-et-approuve)

## 2. Découper et reconstruire : \`split\` et \`StringBuilder\`

\`s.split(" ")\` découpe sur **un** espace : \`"a  b"\` donne \`{"a", "", "b"}\`. Pour découper sur **un ou plusieurs** espaces, on écrit
\`s.trim().split("\\s+")\` (une expression régulière : \`\s\` = un blanc, \`+\` = au moins un).

Concaténer avec \`+\` dans une boucle recopie toute la chaîne à chaque tour ($O(n^2)$). \`StringBuilder\` est une chaîne **modifiable** :
\`append(x)\` ajoute à la fin, \`reverse()\` inverse, \`toString()\` renvoie la \`String\` finale.

\`\`\`java-run
public class Texte {
    public static void main(String[] args) {
        String s = "  l'objectif   est de TROUVER ";
        String[] mots = s.trim().split("\\s+");

        StringBuilder sb = new StringBuilder();              // 1re lettre en majuscule
        for (String mot : mots) {
            sb.append(Character.toUpperCase(mot.charAt(0)))
              .append(mot.substring(1).toLowerCase())
              .append(' ');
        }
        System.out.println(sb.toString().trim());

        StringBuilder inv = new StringBuilder();             // mots dans l'ordre inverse
        for (int i = mots.length - 1; i >= 0; i--) {
            inv.append(mots[i]).append(' ');
        }
        System.out.println(inv.toString().trim());

        String t = "Esope reste ici et se repose".replace(" ", "").toLowerCase();
        System.out.println(t.equals(new StringBuilder(t).reverse().toString()));   // palindrome
    }
}
\`\`\`

> **À pratiquer →** [Majuscules, inversion et palindromes](exo:chaines-stringbuilder)

## 3. \`ArrayList\` : la liste de Java

| | \`String[]\` | \`ArrayList<String>\` |
|---|---|---|
| Taille | fixe (\`length\`) | variable (\`size()\`) |
| Accès | \`t[i]\` | \`l.get(i)\` / \`l.set(i, v)\` |
| Ajout | impossible | \`l.add(v)\` |
| Présence | boucle à écrire | \`l.contains(v)\` (utilise \`equals\`) |
| Suppression | impossible | \`l.remove(v)\` → \`true\` si un élément a été retiré |
| Éléments | primitifs ou objets | **objets** seulement (\`Integer\`, pas \`int\`) |

\`l.remove(v)\` ne retire que la **première** occurrence et renvoie un booléen : \`while (l.remove(v)) { n++; }\` retire **toutes** les occurrences en les comptant.
\`Collections.sort(l)\` trie la liste **en place** (ordre alphabétique pour des \`String\`).

Un paramètre peut être déclaré \`List<String>\` (le type général) : la méthode accepte alors une \`ArrayList\` comme toute autre liste.

\`\`\`java-run
import java.util.*;

public class Registre {
    public static void main(String[] args) {
        ArrayList<String> registre = new ArrayList<>();
        registre.add("Bob"); registre.add("Alice"); registre.add("Bob");
        if (!registre.contains("Chloé")) registre.add("Chloé");
        System.out.println(registre + " taille " + registre.size());

        int n = 0;
        while (registre.remove("Bob")) n++;
        System.out.println(n + " retrait(s) → " + registre);

        Collections.sort(registre);
        System.out.println(registre);
    }
}
\`\`\`

> **À pratiquer →** [Registre d'absences avec ArrayList et HashMap](exo:arraylist-registre)

## 4. \`HashMap<K, V>\` : le dictionnaire de Java

Même schéma de comptage qu'en Python (chapitre Python 2), avec d'autres noms :
\`d.get(k, 0)\` devient \`m.getOrDefault(k, 0)\`, \`d[k] = v\` devient \`m.put(k, v)\`, \`for k, v in d.items()\` devient une boucle sur \`m.entrySet()\`.

\`\`\`java-run
import java.util.*;

public class Occurrences {
    public static void main(String[] args) {
        String texte = "bonjour à tous bonjour tous tous bonjour";
        Map<String, Integer> occ = new HashMap<>();
        for (String mot : texte.split("\\s+")) {
            occ.put(mot, occ.getOrDefault(mot, 0) + 1);
        }

        String meilleur = null;                     // maximum + départage alphabétique
        int max = 0;
        for (Map.Entry<String, Integer> e : occ.entrySet()) {
            int n = e.getValue();
            if (n > max || (n == max && e.getKey().compareTo(meilleur) < 0)) {
                max = n;
                meilleur = e.getKey();
            }
        }
        System.out.println(meilleur + " (" + max + " fois)");   // bonjour et tous : 3 fois → bonjour

        ArrayList<String> frequents = new ArrayList<>();       // filtrer les entrées
        for (Map.Entry<String, Integer> e : occ.entrySet()) {
            if (e.getValue() >= 3) frequents.add(e.getKey());
        }
        Collections.sort(frequents);
        System.out.println(frequents);
    }
}
\`\`\`

- Une \`HashMap\` n'a **pas d'ordre** garanti : pour un résultat stable, trier les clés (\`Collections.sort\`) ou utiliser une \`TreeMap\` (triée par clé).
- **Départager des ex aequo** : \`e.getKey().compareTo(meilleur) < 0\` garde la clé qui vient en premier dans l'ordre alphabétique.
  Le test n'est atteint que si \`n == max\`, donc jamais avec \`meilleur == null\` (dès le 1er tour, \`n > 0 = max\`).

> **À pratiquer →** [Occurrences des mots avec HashMap](exo:hashmap-occurrences) · [Registre d'absences avec ArrayList et HashMap](exo:arraylist-registre)
`,
    cheatSheetTable: {
      caption: "Python ↔ Java",
      headers: ["Python", "Java"],
      rows: [
        ["len(s) / s[i]", "s.length() / s.charAt(i)"],
        ["s[d:f]", "s.substring(d, f)"],
        ["s.split()", "s.trim().split(\"\\\\s+\")  → String[]"],
        ["s.strip() / s.lower()", "s.trim() / s.toLowerCase()"],
        ["s == t (contenu)", "s.equals(t) / s.equalsIgnoreCase(t)"],
        ["s < t (ordre alphabétique)", "s.compareTo(t) < 0"],
        ["s[::-1]", "new StringBuilder(s).reverse().toString()"],
        ["' '.join(l)", "StringBuilder + append, ou String.join(\" \", l)"],
        ["l = []; l.append(x)", "ArrayList<String> l = new ArrayList<>(); l.add(x);"],
        ["len(l) / l[i]", "l.size() / l.get(i)"],
        ["x in l", "l.contains(x)"],
        ["l.remove(x)", "l.remove(x)  → boolean"],
        ["l.sort()", "Collections.sort(l)"],
        ["d = {}; d[k] = v", "Map<K, V> d = new HashMap<>(); d.put(k, v);"],
        ["d.get(k, 0)", "d.getOrDefault(k, 0)"],
        ["for k, v in d.items()", "for (Map.Entry<K, V> e : d.entrySet())  e.getKey(), e.getValue()"],
      ],
    },
    memoryNote: md`
**\`==\` vs \`equals\` :**

\`\`\`
String a = "lu et approuvé";
String b = new Scanner("lu et approuvé").nextLine();
a ───► ["lu et approuvé"]      a == b       → false (deux objets)
b ───► ["lu et approuvé"]      a.equals(b)  → true  (même contenu)
\`\`\`

**Autoboxing** : \`list.add(5)\` convertit automatiquement \`int\` → \`Integer\`.
Piège : \`list.remove(1)\` sur une \`ArrayList<Integer>\` retire l'élément **d'indice** 1 ; pour retirer la **valeur** 1 : \`list.remove(Integer.valueOf(1))\`.

**Pièges :**
- \`split(" ")\` sur \`"a  b"\` produit une chaîne vide entre les deux espaces : utiliser \`split("\\s+")\` ou ignorer les vides.
- \`map.get(cle)\` renvoie \`null\` si la clé est absente → \`NullPointerException\` si on fait \`map.get(cle) + 1\`.
- Modifier une \`ArrayList\` pendant un for-each → \`ConcurrentModificationException\`.
`,
    interactiveExampleCode: md`
import java.util.*;

public class Registre {
    public static void main(String[] args) {
        ArrayList<String> registre = new ArrayList<>();
        registre.add("Bob");
        registre.add("Alice");
        registre.add("Bob");
        registre.add("Bob");

        Map<String, Integer> absences = new TreeMap<>();
        for (String nom : registre) {
            absences.put(nom, absences.getOrDefault(nom, 0) + 1);
        }
        System.out.println(absences);
        System.out.println("Bob sanctionné ? " + (absences.get("Bob") >= 3));
    }
}
`,
    quickQuiz: [
      {
        question: md`Que vaut \`"UFR27:L2:INFO".split(":")[1]\` ?`,
        options: ["\"UFR27\"", "\"L2\"", "\"INFO\"", "\":\""],
        correctIndex: 1,
        explanation: md`\`split\` renvoie \`{"UFR27", "L2", "INFO"}\` ; l'indice 1 est \`"L2"\`.`,
      },
      {
        question: md`Pourquoi \`ArrayList<int>\` ne compile-t-il pas ?`,
        options: ["ArrayList n'existe pas", "Les collections ne contiennent que des objets : il faut Integer", "Il faut préciser une taille", "int est un mot réservé interdit"],
        correctIndex: 1,
        explanation: md`Les génériques n'acceptent que des types **objets** ; \`Integer\` enveloppe \`int\` (conversion automatique : autoboxing).`,
      },
      {
        question: md`Quel appel renvoie 0 si la clé \`"tous"\` est absente d'une \`Map<String, Integer> m\` ?`,
        options: ["m.get(\"tous\")", "m.getOrDefault(\"tous\", 0)", "m.containsKey(\"tous\")", "m.put(\"tous\", 0)"],
        correctIndex: 1,
        explanation: md`\`get\` renverrait \`null\`. \`getOrDefault\` est l'équivalent du \`dict.get(cle, 0)\` de Python.`,
      },
    ],
  },
  exercises: [
    {
      id: "lu-et-approuve",
      title: "Écrire « lu et approuvé » pour sortir",
      difficulty: "Facile",
      isPaperModeAvailable: false,
      tags: ["while", "equals", "TD4"],
      descriptionMarkdown: md`
TD 4, exercice 3. Le programme **impose** d'écrire « lu et approuvé » pour sortir. Pour pouvoir le tester, les saisies successives sont fournies dans un tableau.

Écrire \`Validation.tentatives(String[] saisies)\` qui renvoie le **numéro de la tentative** (à partir de 1) où l'utilisateur a enfin écrit \`lu et approuvé\`
(espaces autour ignorés, majuscules acceptées), ou \`-1\` s'il ne l'a jamais écrit.

\`\`\`java
Validation.tentatives(new String[]{"ok", "lu", "  Lu et approuvé "})   // 3
\`\`\`
`,
      constraints: ["Utiliser une boucle `while` qui s'arrête dès que la phrase est correcte.", "Comparer avec `equalsIgnoreCase` après `trim()`."],
      hints: ["`while (i < saisies.length && !saisies[i].trim().equalsIgnoreCase(\"lu et approuvé\")) i++;`"],
      starterCode: md`
public class Validation {

    public static int tentatives(String[] saisies) {
        return -1;
    }
}
`,
      solutionCode: md`
public class Validation {

    public static int tentatives(String[] saisies) {
        int i = 0;
        while (i < saisies.length && !saisies[i].trim().equalsIgnoreCase("lu et approuvé")) {
            i++;
        }
        return i < saisies.length ? i + 1 : -1;
    }
}
`,
      testCases: [
        T('Validation.tentatives(new String[]{"ok", "lu", "  Lu et approuvé "})', "3"),
        T('Validation.tentatives(new String[]{"lu et approuvé"})', "1"),
        H('Validation.tentatives(new String[]{"non", "lu et approuve"})', "-1", "sans accent : refusé"),
        H("Validation.tentatives(new String[]{})", "-1"),
        H('Validation.tentatives(new String[]{"x", "LU ET APPROUVÉ", "lu et approuvé"})', "2"),
      ],
    },
    {
      id: "chaines-stringbuilder",
      title: "Majuscules, inversion et palindromes (StringBuilder)",
      difficulty: "Facile",
      isPaperModeAvailable: true,
      tags: ["String", "StringBuilder", "split"],
      descriptionMarkdown: md`
Dans la classe \`Texte\` (l'exercice 2 du TD 4 Python, refait en Java) :

1. \`majuscules(String s)\` : majuscule au début de chaque mot, le reste en minuscules, mots séparés par **un** espace ;
2. \`inverserMots(String s)\` : les mots dans l'ordre inverse (\`"a b c"\` → \`"c b a"\`) ;
3. \`estPalindrome(String s)\` : \`true\` si la chaîne se lit pareil dans les deux sens, **en ignorant espaces et casse** (\`"Engage le jeu que je le gagne"\`).

Les espaces multiples entre les mots sont ignorés.
`,
      constraints: ["Utiliser un `StringBuilder` pour construire les résultats."],
      hints: ["`s.trim().split(\"\\\\s+\")` découpe sur un ou plusieurs espaces.", "Palindrome : `s.replace(\" \", \"\").toLowerCase()` puis comparer avec `new StringBuilder(t).reverse().toString()`."],
      starterCode: md`
public class Texte {

    public static String majuscules(String s) {
        return "";
    }

    public static String inverserMots(String s) {
        return "";
    }

    public static boolean estPalindrome(String s) {
        return false;
    }
}
`,
      solutionCode: md`
public class Texte {

    public static String majuscules(String s) {
        StringBuilder sb = new StringBuilder();
        for (String mot : s.trim().split("\\s+")) {
            if (mot.isEmpty()) {
                continue;
            }
            sb.append(Character.toUpperCase(mot.charAt(0)));
            sb.append(mot.substring(1).toLowerCase());
            sb.append(' ');
        }
        return sb.toString().trim();
    }

    public static String inverserMots(String s) {
        String[] mots = s.trim().split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (int i = mots.length - 1; i >= 0; i--) {
            sb.append(mots[i]).append(' ');
        }
        return sb.toString().trim();
    }

    public static boolean estPalindrome(String s) {
        String t = s.replace(" ", "").toLowerCase();
        return t.equals(new StringBuilder(t).reverse().toString());
    }
}
`,
      testCases: [
        T('Texte.majuscules("l\'objectif est de trouver dans un texte non")', "L'objectif Est De Trouver Dans Un Texte Non"),
        T('Texte.inverserMots("un deux trois")', "trois deux un"),
        T('Texte.estPalindrome("Engage le jeu que je le gagne")', "true"),
        H('Texte.majuscules("  jAVA   et   POO ")', "Java Et Poo"),
        H('Texte.majuscules("")', ""),
        H('Texte.inverserMots("seul")', "seul"),
        H('Texte.estPalindrome("Bonjour")', "false"),
        H('Texte.estPalindrome("")', "true"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`Prédisez les valeurs, sans exécuter.`,
          code: md`
String s = "Bonjour";
String t = s.toUpperCase();
String a = "POO";
String b = new String("POO");
System.out.println(s + " " + t);
System.out.println(a == b);
System.out.println(a.equals(b));
System.out.println("UFR27:L2:INFO".substring(6, 8));
`,
          questions: [
            { question: "Ligne 5 ?", answer: "Bonjour BONJOUR" },
            { question: "Ligne 6 ?", answer: "false" },
            { question: "Ligne 7 ?", answer: "true" },
            { question: "Ligne 8 ?", answer: "L2" },
          ],
          steps: [
            { explanation: "`toUpperCase` renvoie une **nouvelle** chaîne : `s` est inchangée (immuable)." },
            { explanation: "`new String(\"POO\")` crée un **autre objet** : `==` compare les références → false ; `equals` compare le contenu → true." },
            { explanation: "Indices : U0 F1 R2 '2'3 '7'4 ':'5 L6 '2'7 → `substring(6, 8)` = \"L2\" (8 exclu)." },
          ],
        },
      ],
    },
    {
      id: "hashmap-occurrences",
      title: "Occurrences des mots avec HashMap",
      difficulty: "Moyen",
      isPaperModeAvailable: false,
      tags: ["HashMap", "split"],
      descriptionMarkdown: md`
L'exercice 3 du TD 4 Python, en Java. Dans la classe \`Compteur\` :

1. \`occurrences(String texte)\` renvoie une \`Map<String, Integer>\` : mot → nombre d'apparitions (mots séparés par un ou plusieurs espaces) ;
2. \`motLePlusFrequent(String texte)\` renvoie le mot le plus fréquent ; en cas d'égalité, le **plus petit dans l'ordre alphabétique** (\`compareTo\`) ; \`null\` si le texte est vide.

\`\`\`java
Compteur.occurrences("bonjour à tous, bonjour tous tous bonjour")
// {bonjour=3, tous=2, tous,=1, à=1}   (affiché trié par clé)
\`\`\`
`,
      constraints: ["$O(n)$ : un seul parcours des mots pour compter."],
      hints: ["`m.put(mot, m.getOrDefault(mot, 0) + 1);`", "Parcourir `m.entrySet()` en gardant le meilleur mot ; `mot.compareTo(meilleur) < 0` pour départager."],
      starterCode: md`
import java.util.*;

public class Compteur {

    public static Map<String, Integer> occurrences(String texte) {
        return new HashMap<>();
    }

    public static String motLePlusFrequent(String texte) {
        return null;
    }
}
`,
      solutionCode: md`
import java.util.*;

public class Compteur {

    public static Map<String, Integer> occurrences(String texte) {
        Map<String, Integer> m = new HashMap<>();
        for (String mot : texte.trim().split("\\s+")) {
            if (!mot.isEmpty()) {
                m.put(mot, m.getOrDefault(mot, 0) + 1);
            }
        }
        return m;
    }

    public static String motLePlusFrequent(String texte) {
        String meilleur = null;
        int max = 0;
        for (Map.Entry<String, Integer> e : occurrences(texte).entrySet()) {
            int n = e.getValue();
            if (n > max || (n == max && e.getKey().compareTo(meilleur) < 0)) {
                max = n;
                meilleur = e.getKey();
            }
        }
        return meilleur;
    }
}
`,
      testCases: [
        T('Compteur.occurrences("bonjour à tous, bonjour tous tous bonjour")', "{bonjour=3, tous=2, tous,=1, à=1}"),
        T('Compteur.motLePlusFrequent("le chat et le chien et le rat")', "le"),
        H('Compteur.occurrences("")', "{}"),
        H('Compteur.motLePlusFrequent("")', "null"),
        H('Compteur.motLePlusFrequent("zoo alpha zoo alpha")', "alpha", "égalité : ordre alphabétique"),
        H('Compteur.occurrences("  a   a b ").get("a")', "2", "espaces multiples"),
      ],
    },
    {
      id: "arraylist-registre",
      title: "Registre d'absences avec ArrayList et HashMap",
      difficulty: "Moyen",
      isPaperModeAvailable: false,
      tags: ["ArrayList", "HashMap", "Collections.sort"],
      descriptionMarkdown: md`
La partie 2 du TD 6 Python, refaite en Java. Dans la classe \`Absences\` :

1. \`ajouteSiAbsent(ArrayList<String> groupe, String nom)\` : ajoute \`nom\` s'il n'est pas déjà dans le groupe ; renvoie \`true\` s'il a été ajouté ;
2. \`compte(List<String> registre)\` : \`Map<String, Integer>\` nom → nombre d'absences ;
3. \`sanctionnes(List<String> registre, int seuil)\` : \`ArrayList<String>\` des noms ayant **au moins** \`seuil\` absences, **triée** par ordre alphabétique ;
4. \`retirerToutes(ArrayList<String> registre, String nom)\` : supprime **toutes** les occurrences de \`nom\` et renvoie le nombre de suppressions.
`,
      constraints: ["Pas de modification d'une liste pendant un for-each."],
      hints: ["`groupe.contains(nom)`", "`Collections.sort(liste);`", "`while (registre.remove(nom)) compteur++;` — `remove(Object)` renvoie `true` s'il a trouvé l'élément."],
      starterCode: md`
import java.util.*;

public class Absences {

    public static boolean ajouteSiAbsent(ArrayList<String> groupe, String nom) {
        return false;
    }

    public static Map<String, Integer> compte(List<String> registre) {
        return new HashMap<>();
    }

    public static ArrayList<String> sanctionnes(List<String> registre, int seuil) {
        return new ArrayList<>();
    }

    public static int retirerToutes(ArrayList<String> registre, String nom) {
        return 0;
    }
}
`,
      solutionCode: md`
import java.util.*;

public class Absences {

    public static boolean ajouteSiAbsent(ArrayList<String> groupe, String nom) {
        if (groupe.contains(nom)) {
            return false;
        }
        groupe.add(nom);
        return true;
    }

    public static Map<String, Integer> compte(List<String> registre) {
        Map<String, Integer> m = new HashMap<>();
        for (String nom : registre) {
            m.put(nom, m.getOrDefault(nom, 0) + 1);
        }
        return m;
    }

    public static ArrayList<String> sanctionnes(List<String> registre, int seuil) {
        ArrayList<String> res = new ArrayList<>();
        for (Map.Entry<String, Integer> e : compte(registre).entrySet()) {
            if (e.getValue() >= seuil) {
                res.add(e.getKey());
            }
        }
        Collections.sort(res);
        return res;
    }

    public static int retirerToutes(ArrayList<String> registre, String nom) {
        int n = 0;
        while (registre.remove(nom)) {
            n++;
        }
        return n;
    }
}
`,
      testCases: [
        T('ArrayList<String> g = new ArrayList<>(Arrays.asList("Alice", "Bob")); boolean a = Absences.ajouteSiAbsent(g, "Bob"); boolean b = Absences.ajouteSiAbsent(g, "Chloé"); return a + " " + b + " " + g;', "false true [Alice, Bob, Chloé]"),
        T('Absences.compte(Arrays.asList("Bob", "Alice", "Bob", "Bob"))', "{Alice=1, Bob=3}"),
        T('Absences.sanctionnes(Arrays.asList("Zoé", "Bob", "Zoé", "Bob", "Ana", "Zoé"), 2)', "[Bob, Zoé]"),
        H('ArrayList<String> r = new ArrayList<>(Arrays.asList("A", "B", "A", "A")); int n = Absences.retirerToutes(r, "A"); return n + " " + r;', "3 [B]"),
        H("Absences.compte(new ArrayList<String>())", "{}"),
        H('Absences.sanctionnes(Arrays.asList("A"), 2)', "[]"),
      ],
    },
  ],
};

export default mod;
