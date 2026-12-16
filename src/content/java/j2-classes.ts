import type { Module } from "../../lib/types.ts";
import { H, md, T } from "../md.ts";

const BIBLIO_BUGGEE = md`
/**
 * 1
 *
 */

// 2
public class Bibliotheque {
    private int nom;
    private Livre[] livres;
    private int nombreLivres;

    // 3
    public bibliotheque(String nom, int capacite) {
        this.nom = nom;
        this.livres = new Livre[capacite];
        this.nombreLivres = 0;
    }

    // 4
    public boolean ajouterLivre(Livre livre) {
        if (nombreLivres < livres.length) {
            livres[nombreLivres] = livre;
            nombreLivres++;
            return true;
        }
        return false;
    }

    // Méthode pour rechercher un livre par titre
    public Livre rechercherParTitre(String titre) {
        for (int i = 0; i < nombreLivres; i++) {
            if (livres[i].getTitre().equalsIgnoreCase(titre)) {
                return livres[i];
            }
        }
        return null;
    }

    // 5
    public void afficherLivresDisponibles() {
        System.out.println("=== Livres disponibles à " + nom + " ===");
        for (int i = 0; i < nombreLivres; i++) {
            if (livres[i].isDisponible()) {
                System.out.println(livres[i]);
            }
        }
    }

    // À COMPLÉTER : nombre de livres actuellement disponibles
    public int nombreDisponibles() {
        return -1;
    }

    // Getters et Setters
    public String getNom() {
        return nom;
    }

    public int getNombreLivres() {
        return nombreLivres;
    }
}

// 6
class Livre {
    private String titre;
    private String auteur;
    private int annee;
    private boolean disponible;

    // Constructeur
    public Livre(String titre, String auteur, int annee) {
        this.titre = titre;
        this.auteur = auteur;
        this.annee = annee;
        this.disponible = true;
    }

    // 7
    public boolean emprunter() {
        if (disponible) {
            disponible = false;
            System.out.println("Le livre '" + titre + "' a été emprunté.");
            return true;
        } else {
            System.out.println("Le livre '" + ttitre + "' n'est pas disponible.");
            return false;
        }
    }

    // 8
    public void Retourner() {
        disponible = true;
        System.out.println("Le livre '" + titre + "' a été retourné.");
    }

    // Getters
    public String getTitre() {
        return titre;
    }

    public String getAuteur() {
        return auteur;
    }

    public int getAnnee() {
        return annee;
    }

    public boolean isDisponible() {
        return disponible;
    }

    // 9
    @Override
    public String toString() {
        return titre + " par " + auteur + " (" + annee + ") - " +
               (disponible ? "Disponible" : "Emprunté");
    }

    // 10
    public static void (String[] args) {
        Bibliotheque maBiblio = new Bibliotheque("Bibliothèque Municipale", 10);
        Livre livre1 = new Livre("Le Petit Prince", "Antoine de Saint-Exupéry", 1943);
        Livre livre2 =     Livre("1984", "George Orwell", 1949);
        Livre livre3 = new Livre("L'Étranger", "Albert Camus", 1942);
        maBiblio.ajouterLivre(livre1);
        maBiblio.ajouterLivre(livre2);
        maBiblio.ajouterLivre(livre3);
        maBiblio.afficherLivresDisponibles();
        livre1.emprunter();
        livre1.emprunter();
        livre1.retourner();
        Livre trouve = maBiblio.rechercherParTitre("1984");
        if (trouve != null) {
            System.out.println("Livre trouvé : " + trouve);
        }
    }
}
`;

const BIBLIO_OK = md`
/**
 * Bibliothèque de capacité fixe : un tableau de Livre et un compteur.
 */
public class Bibliotheque {
    private String nom;
    private Livre[] livres;
    private int nombreLivres;

    public Bibliotheque(String nom, int capacite) {
        this.nom = nom;
        this.livres = new Livre[capacite];
        this.nombreLivres = 0;
    }

    public boolean ajouterLivre(Livre livre) {
        if (nombreLivres < livres.length) {
            livres[nombreLivres] = livre;
            nombreLivres++;
            return true;
        }
        return false;
    }

    public Livre rechercherParTitre(String titre) {
        for (int i = 0; i < nombreLivres; i++) {
            if (livres[i].getTitre().equalsIgnoreCase(titre)) {
                return livres[i];
            }
        }
        return null;
    }

    public void afficherLivresDisponibles() {
        System.out.println("=== Livres disponibles à " + nom + " ===");
        for (int i = 0; i < nombreLivres; i++) {
            if (livres[i].isDisponible()) {
                System.out.println(livres[i]);
            }
        }
    }

    public int nombreDisponibles() {
        int compte = 0;
        for (int i = 0; i < nombreLivres; i++) {
            if (livres[i].isDisponible()) {
                compte++;
            }
        }
        return compte;
    }

    public String getNom() {
        return nom;
    }

    public int getNombreLivres() {
        return nombreLivres;
    }
}

class Livre {
    private String titre;
    private String auteur;
    private int annee;
    private boolean disponible;

    public Livre(String titre, String auteur, int annee) {
        this.titre = titre;
        this.auteur = auteur;
        this.annee = annee;
        this.disponible = true;
    }

    public boolean emprunter() {
        if (disponible) {
            disponible = false;
            System.out.println("Le livre '" + titre + "' a été emprunté.");
            return true;
        } else {
            System.out.println("Le livre '" + titre + "' n'est pas disponible.");
            return false;
        }
    }

    public void retourner() {
        disponible = true;
        System.out.println("Le livre '" + titre + "' a été retourné.");
    }

    public String getTitre() {
        return titre;
    }

    public String getAuteur() {
        return auteur;
    }

    public int getAnnee() {
        return annee;
    }

    public boolean isDisponible() {
        return disponible;
    }

    @Override
    public String toString() {
        return titre + " par " + auteur + " (" + annee + ") - " +
               (disponible ? "Disponible" : "Emprunté");
    }

    public static void main(String[] args) {
        Bibliotheque maBiblio = new Bibliotheque("Bibliothèque Municipale", 10);
        Livre livre1 = new Livre("Le Petit Prince", "Antoine de Saint-Exupéry", 1943);
        Livre livre2 = new Livre("1984", "George Orwell", 1949);
        Livre livre3 = new Livre("L'Étranger", "Albert Camus", 1942);
        maBiblio.ajouterLivre(livre1);
        maBiblio.ajouterLivre(livre2);
        maBiblio.ajouterLivre(livre3);
        maBiblio.afficherLivresDisponibles();
        livre1.emprunter();
        livre1.emprunter();
        livre1.retourner();
        Livre trouve = maBiblio.rechercherParTitre("1984");
        if (trouve != null) {
            System.out.println("Livre trouvé : " + trouve);
        }
    }
}
`;

const mod: Module = {
  id: "java-classes",
  language: "java",
  chapterNumber: 2,
  title: "Classes, objets & encapsulation",
  tagline: "TD 1, TD 3 Ex. 2, TD 7 Ex. 1 : Voiture, Lampe/Interrupteur, Bibliotheque/Livre à déboguer, CompteBancaire encapsulé.",
  lesson: {
    summaryMarkdown: md`
Ce chapitre couvre les TD 1, 3 et 7 : écrire une classe, créer des objets, relier deux objets, protéger les données (encapsulation)
et gérer un tableau d'objets. Les quatre exercices reprennent les sections une à une.

## 1. Classe, objet, instance

Une **classe** est un modèle : elle déclare des **attributs** (l'état) et des **méthodes** (le comportement).
Un **objet** est une **instance** de la classe, créée avec \`new\`, qui possède ses propres valeurs d'attributs.

\`\`\`java-run
public class Voiture {
    // 1) attributs : un exemplaire par objet
    private String marque;
    private int annee;
    private int places;

    // 2) constructeur : même nom que la classe, PAS de type de retour
    public Voiture(String marque, int annee, int places) {
        this.marque = marque;          // this.marque = l'attribut ; marque = le paramètre
        this.annee = annee;
        this.places = places;
    }

    // 3) méthodes d'instance : elles lisent les attributs de L'OBJET sur lequel on les appelle
    public String decrire() {
        return marque + " (" + annee + ") - " + places + " places";
    }

    public int age(int anneeCourante) {    // une méthode peut aussi recevoir des paramètres
        return anneeCourante - annee;
    }

    public String getMarque() {            // getter : lecture contrôlée d'un attribut privé
        return marque;
    }

    @Override
    public String toString() {             // utilisé par println et par la concaténation
        return "Voiture " + marque;
    }

    public static void main(String[] args) {
        Voiture v = new Voiture("Peugeot 208", 2019, 5);   // new appelle le constructeur
        Voiture w = new Voiture("Clio", 2022, 5);          // un 2e objet, indépendant
        System.out.println(v.decrire());
        System.out.println(w.age(2026));
        System.out.println(v);                              // appelle v.toString()
    }
}
\`\`\`

- \`this\` désigne l'objet en cours ; on l'écrit quand un paramètre porte le même nom qu'un attribut.
- Sans \`toString\`, \`println(v)\` afficherait quelque chose comme \`Voiture@1b6d3586\`. \`@Override\` signale qu'on **redéfinit** une méthode existante.

> **À pratiquer →** [Classe Voiture](exo:classe-voiture)

## 2. Deux classes qui collaborent

Un fichier peut contenir **plusieurs classes**, mais **une seule \`public\`** (celle qui donne son nom au fichier).
Un attribut peut désigner **un autre objet** : l'interrupteur « connaît » sa lampe et la commande en appelant ses méthodes.

\`\`\`java-run
class Lampe {
    private boolean allumee = false;
    public void setAllumee(boolean allumee) { this.allumee = allumee; }
    public boolean estAllumee() { return allumee; }
}

public class Interrupteur {
    private boolean etat = false;
    private Lampe lampe;                    // référence vers un objet Lampe

    public Interrupteur(Lampe lampe) {
        this.lampe = lampe;
    }

    public void actionner() {
        etat = !etat;                       // ! inverse un booléen : bascule
        lampe.setAllumee(etat);             // on agit sur l'autre objet
    }

    public static void main(String[] args) {
        Lampe l = new Lampe();
        Interrupteur i = new Interrupteur(l);
        i.actionner();
        System.out.println(l.estAllumee() ? "allumée" : "éteinte");
        i.actionner();
        System.out.println(l.estAllumee() ? "allumée" : "éteinte");
    }
}
\`\`\`

L'interrupteur et \`main\` désignent **le même** objet lampe : ce que fait \`actionner()\` est visible depuis \`l\`.

> **À pratiquer →** [Lampe et Interrupteur](exo:lampe-interrupteur)

## 3. Encapsulation : protéger l'état (TD 7)

On déclare les attributs **\`private\`** : seules les méthodes de la classe y touchent. Le reste du programme passe par des méthodes **\`public\`**
qui **vérifient les règles** (un solde ne devient pas négatif par une affectation directe).

| Modificateur | Classe | Paquetage | Sous-classe | Partout |
|---|---|---|---|---|
| \`private\` | ✔ | | | |
| *(aucun)* | ✔ | ✔ | | |
| \`protected\` | ✔ | ✔ | ✔ | |
| \`public\` | ✔ | ✔ | ✔ | ✔ |

Une méthode métier a deux façons de **refuser** une opération invalide :
- **renvoyer un booléen** : \`retirer\` renvoie \`false\` et ne change rien (l'appelant teste le résultat) ;
- **lever une exception** : \`throw new IllegalArgumentException("message");\` interrompt la méthode, comme \`raise\` en Python.

\`\`\`java-run
public class Compte {
    private double solde;

    public void deposer(double montant) {
        if (montant <= 0) {
            throw new IllegalArgumentException("Montant invalide : " + montant);
        }
        solde += montant;
    }

    public boolean retirer(double montant) {
        if (montant <= 0 || montant > solde) {
            return false;                       // refus silencieux, solde inchangé
        }
        solde -= montant;
        return true;
    }

    public static void main(String[] args) {
        Compte c = new Compte();
        c.deposer(100);
        System.out.println(c.retirer(30) + " " + c.retirer(500) + " " + c.solde);
        try {
            c.deposer(-5);
        } catch (IllegalArgumentException e) {
            System.out.println("Refusé : " + e.getMessage());
        }
    }
}
\`\`\`

(\`c.solde\` est accessible ici parce que \`main\` est **dans** la classe ; depuis une autre classe, ce serait une erreur de compilation.)

> **À pratiquer →** [Compte bancaire encapsulé](exo:compte-bancaire)

## 4. Un tableau d'objets de capacité fixe

\`Livre[] livres = new Livre[capacite];\` crée un tableau de **références nulles** : aucune case ne contient encore de livre.
Un compteur \`nombreLivres\` indique combien de cases sont remplies ; on ajoute **à l'indice \`nombreLivres\`** puis on l'incrémente.

\`\`\`
capacite = 4, après deux ajouts :
livres ──► [ Livre"1984" | Livre"L'Étranger" | null | null ]      nombreLivres = 2
\`\`\`

- Ajouter : refuser si \`nombreLivres == livres.length\` (tableau plein).
- Parcourir : de \`0\` à \`nombreLivres - 1\`, **pas** jusqu'à \`livres.length\` (sinon on appelle une méthode sur \`null\` → \`NullPointerException\`).
- Rechercher : comparer les titres avec \`equalsIgnoreCase\` (ignore la casse) et renvoyer **\`null\`** si rien n'est trouvé.
- Compter : un compteur local incrémenté quand la condition est vraie (\`if (livres[i].isDisponible()) compte++;\`).

> **À pratiquer →** [Bibliotheque & Livre : déboguer et compléter](exo:bibliotheque-debug)

## 5. Lire les erreurs de compilation (TD 3)

Le TD 3 fournit un code qui **ne compile pas**. Méthode : lire la **première** erreur (fichier, ligne, message), la corriger, recompiler.

| Message de \`javac\` | Cause habituelle |
|---|---|
| \`invalid method declaration; return type required\` | constructeur dont le nom diffère de la classe (\`bibliotheque\` ≠ \`Bibliotheque\`) |
| \`cannot find symbol\` | faute de frappe ou de casse (\`Retourner()\` vs \`retourner()\`), variable non déclarée, \`new\` oublié |
| \`incompatible types: String cannot be converted to int\` | attribut déclaré avec le mauvais type |
| \`<identifier> expected\` | nom manquant (\`public static void (String[] args)\`) |
| \`missing return statement\` | une branche d'une méthode non \`void\` ne renvoie rien |

> **À pratiquer →** [Bibliotheque & Livre : déboguer et compléter](exo:bibliotheque-debug)
`,
    cheatSheetTable: {
      caption: "Anatomie d'une classe",
      headers: ["Élément", "Syntaxe", "Remarque"],
      rows: [
        ["Attribut", "private String marque;", "un par objet"],
        ["Constructeur", "public Voiture(String m) { this.marque = m; }", "pas de type de retour"],
        ["Instanciation", "Voiture v = new Voiture(...);", "v est une référence"],
        ["Méthode d'instance", "v.decrire()", "agit sur l'objet v"],
        ["Getter", "public String getMarque() { return marque; }", "lecture contrôlée"],
        ["Setter", "public void setAllumee(boolean a) { allumee = a; }", "écriture contrôlée"],
        ["toString", "@Override public String toString()", "affichage par println"],
        ["Attribut objet", "private Lampe lampe;", "l'objet en connaît un autre"],
        ["Bascule", "etat = !etat;", "inverser un booléen"],
        ["Refus (booléen)", "if (...) return false;", "l'appelant teste le résultat"],
        ["Refus (exception)", "throw new IllegalArgumentException(\"...\");", "interrompt la méthode"],
        ["Tableau d'objets", "Livre[] t = new Livre[n];", "n références null au départ"],
        ["Comparer des titres", "a.equalsIgnoreCase(b)", "contenu, sans tenir compte de la casse"],
      ],
    },
    memoryNote: md`
**Mémoire après \`Voiture a = new Voiture("Peugeot 208", ...); Voiture b = a;\`**

\`\`\`
   PILE (variables)            TAS (objets)
   a ──────────┐
               ├──────► ┌ Voiture ─────────────┐
   b ──────────┘        │ marque = "Peugeot 208"│
                        │ places = 5            │
                        └───────────────────────┘
\`\`\`

\`b = a\` **copie la référence**, pas l'objet : \`b.setPlaces(7)\` modifie aussi ce que voit \`a\` (comme les listes Python).

**Pièges classiques (TD 3) :**
- Constructeur dont la casse diffère de la classe (\`bibliotheque\` vs \`Bibliotheque\`) → le compilateur y voit une méthode sans type de retour : erreur.
- Oublier \`new\` : \`Livre l = Livre(...)\` ne compile pas.
- Type d'attribut incohérent (\`private int nom\` recevant une \`String\`).
- Appeler \`retourner()\` alors que la méthode s'appelle \`Retourner()\` (Java est sensible à la casse).
- \`main\` sans son nom : \`public static void (String[] args)\`.
`,
    interactiveExampleCode: md`
public class CompteBancaire {
    private String nomClient;
    private double solde;

    public CompteBancaire(String nomClient, double soldeInitial) {
        this.nomClient = nomClient;
        this.solde = soldeInitial;
    }

    public void deposer(double montant) {
        if (montant <= 0) {
            throw new IllegalArgumentException("Montant invalide : " + montant);
        }
        solde += montant;
    }

    public boolean retirer(double montant) {
        if (montant <= 0 || montant > solde) {
            return false;            // refusé : le solde reste cohérent
        }
        solde -= montant;
        return true;
    }

    public double getSolde() {
        return solde;
    }

    public static void main(String[] args) {
        CompteBancaire c = new CompteBancaire("Alice", 100);
        c.deposer(50);
        System.out.println(c.retirer(500) + " -> " + c.getSolde());
        System.out.println(c.retirer(30) + " -> " + c.getSolde());
        // c.solde = -1000;   // ne compile pas hors de la classe : solde est private
    }
}
`,
    quickQuiz: [
      {
        question: md`Quelle est la différence entre une **classe** et un **objet** ?`,
        options: [
          "Aucune, ce sont des synonymes",
          "La classe est le modèle, l'objet une instance créée avec new",
          "L'objet est le modèle, la classe une instance",
          "Une classe ne contient que des méthodes",
        ],
        correctIndex: 1,
        explanation: md`La classe décrit attributs et méthodes ; chaque \`new\` crée un objet (instance) avec ses propres valeurs.`,
      },
      {
        question: md`Pourquoi ce constructeur ne compile-t-il pas dans \`public class Bibliotheque\` ?
\`\`\`java
public bibliotheque(String nom, int capacite) { ... }
\`\`\``,
        options: ["Il manque void", "Le nom doit être exactement celui de la classe (casse comprise)", "Un constructeur doit être private", "Il faut return this"],
        correctIndex: 1,
        explanation: md`Java est sensible à la casse : \`bibliotheque\` n'est pas le nom de la classe, donc c'est vu comme une **méthode** sans type de retour → erreur.`,
      },
      {
        question: md`Avec \`private double solde;\`, que se passe-t-il pour \`compte.solde = -1000;\` écrit dans une **autre** classe ?`,
        options: ["Le solde devient -1000", "Erreur de compilation", "Exception à l'exécution", "L'affectation est ignorée"],
        correctIndex: 1,
        explanation: md`\`private\` interdit l'accès hors de la classe : c'est le compilateur qui protège l'invariant. C'est tout l'intérêt de l'**encapsulation**.`,
      },
    ],
  },
  exercises: [
    {
      id: "classe-voiture",
      title: "Classe Voiture (Peugeot 208, hybride, 2019, 5 places)",
      difficulty: "Facile",
      isPaperModeAvailable: true,
      tags: ["classe", "constructeur", "toString", "TD1"],
      descriptionMarkdown: md`
TD 1, exercice 1. Créer une classe \`Voiture\` caractérisée par sa **marque**, son **type de carburant**, son **année de mise en circulation** et son **nombre de places**.

- Un constructeur \`Voiture(String marque, String carburant, int annee, int places)\` ;
- Deux méthodes qui décrivent la voiture :
  - \`decrire()\` → \`"Peugeot 208 (hybride, 2019) - 5 places"\` ;
  - \`age(int anneeCourante)\` → nombre d'années depuis la mise en circulation ;
- \`toString()\` → \`"Voiture Peugeot 208"\` ;
- des getters \`getMarque()\`, \`getPlaces()\` ;
- un \`main\` (instance principale) qui crée la Peugeot 208 hybride de 2019 à 5 places et l'affiche.
`,
      constraints: ["Attributs `private`.", "Respecter exactement les formats de texte."],
      hints: ["Dans le constructeur : `this.marque = marque;` etc.", "`decrire` : concaténation `marque + \" (\" + carburant + \", \" + annee + \") - \" + places + \" places\"`."],
      starterCode: md`
public class Voiture {

    // attributs

    // constructeur

    public String decrire() {
        return "";
    }

    public int age(int anneeCourante) {
        return 0;
    }

    public static void main(String[] args) {
        // instance principale : Peugeot 208, hybride, 2019, 5 places
    }
}
`,
      solutionCode: md`
public class Voiture {
    private String marque;
    private String carburant;
    private int annee;
    private int places;

    public Voiture(String marque, String carburant, int annee, int places) {
        this.marque = marque;
        this.carburant = carburant;
        this.annee = annee;
        this.places = places;
    }

    public String decrire() {
        return marque + " (" + carburant + ", " + annee + ") - " + places + " places";
    }

    public int age(int anneeCourante) {
        return anneeCourante - annee;
    }

    public String getMarque() {
        return marque;
    }

    public int getPlaces() {
        return places;
    }

    @Override
    public String toString() {
        return "Voiture " + marque;
    }

    public static void main(String[] args) {
        Voiture v = new Voiture("Peugeot 208", "hybride", 2019, 5);
        System.out.println(v.decrire());
        System.out.println(v);
    }
}
`,
      testCases: [
        T('new Voiture("Peugeot 208", "hybride", 2019, 5).decrire()', "Peugeot 208 (hybride, 2019) - 5 places"),
        T('new Voiture("Peugeot 208", "hybride", 2019, 5).age(2026)', "7"),
        T('new Voiture("Peugeot 208", "hybride", 2019, 5)', "Voiture Peugeot 208", false, "toString()"),
        H('new Voiture("Clio", "essence", 2024, 4).getPlaces()', "4"),
        H('Voiture a = new Voiture("Twingo", "électrique", 2021, 4); Voiture b = new Voiture("C3", "diesel", 2015, 5); return a.getMarque() + "/" + b.getMarque();', "Twingo/C3", "deux instances indépendantes"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`Questions de cours (TD 1). Répondez en un ou deux mots.`,
          code: md`
Voiture v1 = new Voiture("Peugeot 208", "hybride", 2019, 5);
Voiture v2 = v1;
Voiture v3 = new Voiture("Peugeot 208", "hybride", 2019, 5);
`,
          questions: [
            { question: "Combien d'objets Voiture existent après ces 3 lignes ?", answer: "2" },
            { question: "`v1 == v2` vaut ?", answer: "true" },
            { question: "`v1 == v3` vaut ?", answer: "false" },
          ],
          steps: [
            { explanation: "Chaque `new` crée un objet : il y en a 2. `v2 = v1` copie seulement la **référence**.", memory: "v1 ──┐\nv2 ──┴──► Voiture#1 (Peugeot 208)\nv3 ─────► Voiture#2 (Peugeot 208)" },
            { explanation: "`==` compare les références : v1 et v2 désignent le même objet (true) ; v3 est un autre objet, même s'il a les mêmes valeurs (false)." },
          ],
        },
      ],
    },
    {
      id: "lampe-interrupteur",
      title: "Lampe et Interrupteur",
      difficulty: "Facile",
      isPaperModeAvailable: false,
      tags: ["classes", "attributs", "TD1"],
      descriptionMarkdown: md`
TD 1, exercice 3, complété par un comportement. Deux classes dans le même fichier :

- \`Lampe\` : attributs \`nom\`, \`type\`, \`puissance\` (en watts, \`int\`) et \`allumee\` (\`false\` au départ). Méthodes \`estAllumee()\`, \`setAllumee(boolean)\`, \`toString()\` → \`"Lampe salon (LED, 9 W) : éteinte"\` ou \`"... : allumée"\`.
- \`Interrupteur\` : attributs \`etat\` (\`boolean\`, \`false\` au départ), \`type\`, \`couleur\`, \`forme\`, et la \`Lampe\` qu'il commande.
  Constructeur \`Interrupteur(String type, String couleur, String forme, Lampe lampe)\`, méthode \`actionner()\` qui inverse l'état **et** allume/éteint la lampe, et \`getEtat()\`.

\`\`\`java
Lampe l = new Lampe("salon", "LED", 9);
Interrupteur i = new Interrupteur("va-et-vient", "blanc", "carré", l);
i.actionner();   // l.toString() → "Lampe salon (LED, 9 W) : allumée"
\`\`\`
`,
      constraints: ["Une seule classe `public` par fichier : ici `Interrupteur`."],
      hints: ["`etat = !etat;` puis `lampe.setAllumee(etat);`", "`(allumee ? \"allumée\" : \"éteinte\")`"],
      starterCode: md`
class Lampe {
    // attributs : nom, type, puissance, allumee

}

public class Interrupteur {
    // attributs : etat, type, couleur, forme, lampe

}
`,
      solutionCode: md`
class Lampe {
    private String nom;
    private String type;
    private int puissance;
    private boolean allumee;

    public Lampe(String nom, String type, int puissance) {
        this.nom = nom;
        this.type = type;
        this.puissance = puissance;
        this.allumee = false;
    }

    public boolean estAllumee() {
        return allumee;
    }

    public void setAllumee(boolean allumee) {
        this.allumee = allumee;
    }

    @Override
    public String toString() {
        return "Lampe " + nom + " (" + type + ", " + puissance + " W) : " + (allumee ? "allumée" : "éteinte");
    }
}

public class Interrupteur {
    private boolean etat;
    private String type;
    private String couleur;
    private String forme;
    private Lampe lampe;

    public Interrupteur(String type, String couleur, String forme, Lampe lampe) {
        this.type = type;
        this.couleur = couleur;
        this.forme = forme;
        this.lampe = lampe;
        this.etat = false;
    }

    public void actionner() {
        etat = !etat;
        lampe.setAllumee(etat);
    }

    public boolean getEtat() {
        return etat;
    }
}
`,
      testCases: [
        T('new Lampe("salon", "LED", 9)', "Lampe salon (LED, 9 W) : éteinte", false, "new Lampe(\"salon\", \"LED\", 9).toString()"),
        T('Lampe l = new Lampe("salon", "LED", 9); Interrupteur i = new Interrupteur("va-et-vient", "blanc", "carré", l); i.actionner(); return l;', "Lampe salon (LED, 9 W) : allumée", false, "après un actionner()"),
        H('Lampe l = new Lampe("bureau", "halogène", 40); Interrupteur i = new Interrupteur("simple", "noir", "rond", l); i.actionner(); i.actionner(); return l.estAllumee() + " " + i.getEtat();', "false false", "deux actionnements"),
        H('Lampe l = new Lampe("a", "b", 1); Interrupteur i = new Interrupteur("c", "d", "e", l); return i.getEtat();', "false"),
      ],
    },
    {
      id: "compte-bancaire",
      title: "Compte bancaire encapsulé",
      difficulty: "Moyen",
      isPaperModeAvailable: true,
      tags: ["encapsulation", "private", "exceptions", "TD7"],
      descriptionMarkdown: md`
TD 7, exercice 1 (version **avec** encapsulation). La classe \`CompteBancaire\` a deux attributs **privés** : le nom du client et le solde.

- \`CompteBancaire(String nomClient, double soldeInitial)\` ;
- \`deposer(double montant)\` : ajoute le montant ; si \`montant <= 0\` → \`throw new IllegalArgumentException(...)\` ;
- \`retirer(double montant)\` : renvoie \`false\` (et ne change rien) si le montant est \`<= 0\` ou supérieur au solde, sinon retire et renvoie \`true\` ;
- \`getSolde()\` et \`getNomClient()\` ;
- \`afficherSolde()\` renvoie \`"Solde de Alice : 150.0 €"\`.
`,
      constraints: ["Aucun setter public sur le solde : il ne change que par `deposer` / `retirer`."],
      hints: ["`if (montant <= 0) throw new IllegalArgumentException(\"Montant invalide\");`", "`\"Solde de \" + nomClient + \" : \" + solde + \" €\"`"],
      starterCode: md`
public class CompteBancaire {

    public CompteBancaire(String nomClient, double soldeInitial) {
    }

    public void deposer(double montant) {
    }

    public boolean retirer(double montant) {
        return false;
    }

    public double getSolde() {
        return 0;
    }

    public String getNomClient() {
        return null;
    }

    public String afficherSolde() {
        return "";
    }
}
`,
      solutionCode: md`
public class CompteBancaire {
    private String nomClient;
    private double solde;

    public CompteBancaire(String nomClient, double soldeInitial) {
        this.nomClient = nomClient;
        this.solde = soldeInitial;
    }

    public void deposer(double montant) {
        if (montant <= 0) {
            throw new IllegalArgumentException("Montant invalide : " + montant);
        }
        solde += montant;
    }

    public boolean retirer(double montant) {
        if (montant <= 0 || montant > solde) {
            return false;
        }
        solde -= montant;
        return true;
    }

    public double getSolde() {
        return solde;
    }

    public String getNomClient() {
        return nomClient;
    }

    public String afficherSolde() {
        return "Solde de " + nomClient + " : " + solde + " €";
    }
}
`,
      testCases: [
        T('CompteBancaire c = new CompteBancaire("Alice", 100); c.deposer(50); return c.afficherSolde();', "Solde de Alice : 150.0 €"),
        T('CompteBancaire c = new CompteBancaire("Alice", 100); return c.retirer(500) + " " + c.getSolde();', "false 100.0", false, "retrait refusé"),
        T('CompteBancaire c = new CompteBancaire("Bob", 80); return c.retirer(30) + " " + c.getSolde();', "true 50.0"),
        H('new CompteBancaire("Bob", 10).deposer(-5); return null;', "throws IllegalArgumentException"),
        H('CompteBancaire c = new CompteBancaire("Bob", 10); return c.retirer(0);', "false"),
        H('CompteBancaire c = new CompteBancaire("Chloé", 20); return c.retirer(20) + " " + c.getSolde() + " " + c.getNomClient();', "true 0.0 Chloé", "retirer exactement le solde"),
      ],
      paperTasks: [
        {
          kind: "debug",
          prompt: md`Version **sans** encapsulation (attributs publics). Ce code compile-t-il, et que vaut le solde ?`,
          code: md`
class CompteSansEncapsulation {
    public String nomClient;
    public double solde;
}

CompteSansEncapsulation c = new CompteSansEncapsulation();
c.nomClient = "Alice";
c.solde = 100;
c.solde = c.solde - 500;
`,
          questions: [
            { question: "Le code compile-t-il (oui/non) ?", answer: "oui" },
            { question: "Valeur finale de `c.solde` ?", answer: "-400.0", accepted: ["-400"] },
            { question: "Avec `private double solde`, la ligne 9 compilerait-elle depuis une autre classe (oui/non) ?", answer: "non" },
          ],
          steps: [
            { explanation: "Sans encapsulation, n'importe quel code peut écrire dans `solde` : aucune règle métier n'est vérifiée.", memory: "c.solde : 100.0 → -400.0   (découvert non contrôlé !)" },
            { explanation: "Avec `private`, l'accès direct est refusé **à la compilation** ; on doit passer par `retirer`, qui refuse un montant supérieur au solde." },
          ],
        },
      ],
    },
    {
      id: "bibliotheque-debug",
      title: "Bibliotheque & Livre : déboguer et compléter",
      difficulty: "Type Annale",
      isPaperModeAvailable: true,
      tags: ["débogage", "tableau d'objets", "equalsIgnoreCase", "TD3"],
      descriptionMarkdown: md`
TD 3, exercice 2. Le code de l'éditeur **ne compile pas** : il contient les erreurs de syntaxe du TD.

1. Repérez et corrigez **toutes** les erreurs (lisez le message de \`javac\` dans la console).
2. Complétez \`nombreDisponibles()\` qui renvoie le nombre de livres actuellement disponibles.

Comportement attendu : \`ajouterLivre\` refuse un livre si la bibliothèque est pleine, \`rechercherParTitre\` est **insensible à la casse** et renvoie \`null\` si absent,
\`emprunter\` renvoie \`false\` si le livre est déjà emprunté, \`retourner()\` le rend disponible.
`,
      constraints: ["Ne pas changer les signatures publiques (les tests les utilisent).", "La classe `Livre` reste dans le même fichier, non publique."],
      hints: [
        "Il y a 6 erreurs : un type d'attribut, la casse du constructeur, une faute de frappe dans un nom de variable, la casse d'une méthode, le nom de `main`, et un mot-clé manquant.",
        "`getNom()` renvoie une `String` : quel doit être le type de l'attribut `nom` ?",
        "`nombreDisponibles` : parcourir de 0 à `nombreLivres - 1` et compter les `isDisponible()`.",
      ],
      starterCode: BIBLIO_BUGGEE,
      solutionCode: BIBLIO_OK,
      testCases: [
        T('Bibliotheque b = new Bibliotheque("BU", 2); b.ajouterLivre(new Livre("1984", "George Orwell", 1949)); return b.rechercherParTitre("1984");', "1984 par George Orwell (1949) - Disponible"),
        T('Bibliotheque b = new Bibliotheque("BU", 5); b.ajouterLivre(new Livre("Le Petit Prince", "Antoine de Saint-Exupéry", 1943)); return b.rechercherParTitre("le petit PRINCE") != null;', "true", false, "recherche insensible à la casse"),
        T('Livre l = new Livre("1984", "George Orwell", 1949); return l.emprunter() + " " + l.emprunter() + " " + l;', "true false 1984 par George Orwell (1949) - Emprunté"),
        H('Bibliotheque b = new Bibliotheque("BU", 1); return b.ajouterLivre(new Livre("A", "x", 1)) + " " + b.ajouterLivre(new Livre("B", "y", 2)) + " " + b.getNombreLivres();', "true false 1", "capacité fixe"),
        H('Livre l = new Livre("A", "x", 2000); l.emprunter(); l.retourner(); return l.isDisponible();', "true"),
        H('Bibliotheque b = new Bibliotheque("BU", 3); Livre a = new Livre("A", "x", 1); b.ajouterLivre(a); b.ajouterLivre(new Livre("B", "y", 2)); a.emprunter(); return b.nombreDisponibles();', "1"),
        H('Bibliotheque b = new Bibliotheque("BU", 3); return b.rechercherParTitre("absent");', "null"),
        H('return new Bibliotheque("Bibliothèque Municipale", 3).getNom();', "Bibliothèque Municipale"),
      ],
      paperTasks: [
        {
          kind: "debug",
          prompt: md`Sans compilateur, relevez les erreurs (TD 3 question 2). Extraits du code :`,
          code: md`
public class Bibliotheque {
    private int nom;
    public bibliotheque(String nom, int capacite) { this.nom = nom; ... }
    public String getNom() { return nom; }
}
class Livre {
    ... System.out.println("Le livre '" + ttitre + "' n'est pas disponible.");
    public void Retourner() { ... }
    public static void (String[] args) {
        Livre livre2 =     Livre("1984", "George Orwell", 1949);
        livre1.retourner();
    }
}
`,
          questions: [
            { question: "Quel type doit avoir l'attribut `nom` ?", answer: "String" },
            { question: "Quel mot-clé manque à la ligne 10 ?", answer: "new" },
            { question: "Quel nom manque à la ligne 9 ?", answer: "main" },
            { question: "Combien d'erreurs au total (ligne 2, 3, 7, 8/11, 9, 10) ?", answer: "6" },
          ],
          steps: [
            { explanation: "Ligne 2 : `nom` reçoit une `String` et `getNom()` renvoie une `String` → `private String nom;`." },
            { explanation: "Ligne 3 : le constructeur doit s'appeler **exactement** `Bibliotheque`." },
            { explanation: "Ligne 7 : `ttitre` n'existe pas → `titre`." },
            { explanation: "Lignes 8 et 11 : la méthode s'appelle `Retourner` mais on appelle `retourner()` → renommer en `retourner` (convention : minuscule)." },
            { explanation: "Ligne 9 : `public static void main(String[] args)`. Ligne 10 : `new Livre(...)` — sans `new`, Java cherche une **méthode** `Livre`." },
            { explanation: "Blocs numérotés du sujet : 1 = commentaire Javadoc, 2 = déclaration de la classe publique, 3 = constructeur, 4 = ajout avec contrôle de capacité, 5 = affichage des disponibles, 6 = seconde classe (non publique), 7 = emprunt, 8 = retour, 9 = redéfinition de `toString`, 10 = méthode principale." },
          ],
        },
      ],
    },
  ],
};

export default mod;
