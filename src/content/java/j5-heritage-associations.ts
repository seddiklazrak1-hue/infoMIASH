import type { Module } from "../../lib/types.ts";
import { H, md, T } from "../md.ts";

const mod: Module = {
  id: "java-heritage-associations",
  language: "java",
  chapterNumber: 5,
  title: "Héritage & associations entre classes",
  tagline: "TD 7 Ex. 2 & TD 8 : Vehicule/Voiture (extends), Auteur/Livre (association), Salle/Élève (agrégation), Maison/Pièce (composition), Garage.",
  lesson: {
    summaryMarkdown: md`
Ce chapitre couvre le TD 7 (exercice 2) et le TD 8 : l'**héritage** (« est un ») puis les trois façons pour un objet d'en **contenir** ou d'en **connaître** d'autres
(association, agrégation, composition), avec les méthodes qui gèrent ces collections d'objets.

## 1. Héritage : « est un » (TD 7)

\`class Voiture extends Vehicule\` : une voiture **est un** véhicule. Elle **hérite** des attributs et méthodes de \`Vehicule\` et en ajoute.

\`\`\`java-run
class Vehicule {
    protected String marque;      // protected : visible dans les sous-classes
    protected String carburant;
    protected int annee;

    public Vehicule(String marque, String carburant, int annee) {
        this.marque = marque;
        this.carburant = carburant;
        this.annee = annee;
    }

    public String decrire() {
        return marque + " (" + carburant + ", " + annee + ")";
    }

    public String getMarque() {
        return marque;
    }
}

public class Voiture extends Vehicule {
    private int places;           // seul attribut AJOUTÉ : les autres sont hérités

    public Voiture(String marque, String carburant, int annee, int places) {
        super(marque, carburant, annee);   // 1re instruction : constructeur parent
        this.places = places;
    }

    @Override                              // redéfinition
    public String decrire() {
        return super.decrire() + " - " + places + " places";
    }

    public static void main(String[] args) {
        Voiture v = new Voiture("Peugeot 208", "hybride", 2019, 7);
        System.out.println(v.getMarque());         // méthode héritée, non réécrite
        Vehicule w = v;                            // polymorphisme : une Voiture EST un Vehicule
        System.out.println(w.decrire());           // c'est la version de Voiture qui s'exécute
        System.out.println(w instanceof Voiture);
    }
}
\`\`\`

- \`super(...)\` appelle le constructeur de la classe mère : obligatoire (et en **première** ligne) si elle n'a pas de constructeur sans argument.
- \`super.decrire()\` réutilise la version parente au lieu de la recopier.
- \`@Override\` : le compilateur vérifie qu'on redéfinit bien une méthode existante (même nom, mêmes paramètres).
- \`private\` n'est **pas** visible dans la sous-classe : d'où \`protected\` (ou un getter).
- **Polymorphisme** : une variable de type \`Vehicule\` peut désigner une \`Voiture\` ; c'est la méthode de l'**objet réel** qui s'exécute. \`instanceof\` teste ce type réel.

> **À pratiquer →** [Vehicule et Voiture](exo:vehicule-voiture)

## 2. Les trois relations « a un » (TD 8)

| Relation | Sens | Durée de vie | Exemple du TD 8 | En Java |
|---|---|---|---|---|
| **Association simple** | « connaît / utilise » | indépendantes | un Livre a un Auteur ; une Voiture a un Conducteur | attribut référence passé au constructeur |
| **Agrégation** | « contient, mais les parties existent seules » | la partie survit au tout | une Salle agrège des Élèves ; un Garage des Voitures | \`ArrayList\` d'objets **créés ailleurs**, ajoutés par une méthode |
| **Composition** | « est composé de » | la partie **meurt avec** le tout | une Maison et ses Pièces ; une Voiture et son Moteur | le tout **crée lui-même** ses parties (\`new\` dans le tout) |

En UML : association = trait, agrégation = losange **vide** ◇, composition = losange **plein** ◆ côté « tout ».

## 3. Association simple : garder une référence

Le livre stocke **une référence** vers l'objet auteur (pas une copie de son nom). Plusieurs livres peuvent donc partager **le même** auteur,
et \`==\` permet de savoir si deux références désignent **le même objet**.

\`\`\`java-run
class Auteur {
    private String nom;
    public Auteur(String nom) { this.nom = nom; }
    public String getNom() { return nom; }
}

public class Livre {
    private String titre;
    private Auteur auteur;                       // association
    public Livre(String titre, Auteur auteur) { this.titre = titre; this.auteur = auteur; }
    public Auteur getAuteur() { return auteur; }

    public static void main(String[] args) {
        Auteur hugo = new Auteur("Victor Hugo");
        Livre[] livres = {new Livre("Les Misérables", hugo), new Livre("Germinal", new Auteur("Zola"))};
        int n = 0;
        for (Livre l : livres) {
            if (l.getAuteur() == hugo) n++;      // même OBJET auteur
        }
        System.out.println(n + " livre(s) de " + hugo.getNom());
    }
}
\`\`\`

> **À pratiquer →** [Auteur et Livre](exo:auteur-livre)

## 4. Agrégation : gérer une liste d'objets reçus

Le tout possède une \`ArrayList\` et des méthodes \`ajouter\` / \`retirer\` qui reçoivent des objets **créés à l'extérieur** :
retirer un élève de la salle ne le détruit pas.

- **Refuser un doublon** : soit par un critère métier (parcourir la liste et comparer l'INE avec \`equals\`), soit par identité (\`liste.contains(v)\`, qui compare les références tant que \`equals\` n'est pas redéfini).
- **Retirer par critère** : parcourir avec un indice et \`liste.remove(i)\`, puis \`return true\` immédiatement (ne pas continuer à parcourir une liste qu'on vient de modifier).
- **Afficher la liste** : un \`StringBuilder\`, avec un séparateur **entre** les éléments seulement (\`if (i > 0) sb.append(", ");\`), et un cas « liste vide ».

\`\`\`java-run
import java.util.ArrayList;

public class Salle {
    private ArrayList<String> ines = new ArrayList<>();

    public boolean ajouter(String ine) {
        for (String x : ines) {
            if (x.equals(ine)) return false;       // déjà présent
        }
        ines.add(ine);
        return true;
    }

    public boolean retirer(String ine) {
        for (int i = 0; i < ines.size(); i++) {
            if (ines.get(i).equals(ine)) {
                ines.remove(i);
                return true;
            }
        }
        return false;
    }

    public String liste() {
        if (ines.isEmpty()) return "(vide)";
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < ines.size(); i++) {
            if (i > 0) sb.append(", ");
            sb.append(ines.get(i));
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        Salle s = new Salle();
        System.out.println(s.ajouter("123A") + " " + s.ajouter("456B") + " " + s.ajouter("123A"));
        System.out.println(s.liste());
        s.retirer("123A");
        System.out.println(s.liste());
    }
}
\`\`\`

> **À pratiquer →** [Salle et Élèves](exo:salle-eleves)

## 5. Composition : le tout crée et protège ses parties

- Le tout fait lui-même le \`new\` : \`ajouterPiece(String nom, double surface)\` reçoit les **données** et crée la pièce ; aucune méthode ne reçoit un objet \`Piece\` venu de l'extérieur.
- On peut empêcher les autres classes de créer des parties en ne mettant **pas** \`public\` devant le constructeur de \`Piece\`.
- Ne jamais renvoyer la liste interne (\`return pieces;\`) : l'appelant pourrait la modifier. On renvoie une **copie** (par exemple une nouvelle \`ArrayList\` des noms).
- Calculs sur les parties : une boucle qui cumule (\`total += p.getSurface();\`).

> **À pratiquer →** [Maison et Pièces](exo:maison-pieces)

## 6. Tout combiner : le garage (TD 8, exercice 4)

\`Voiture\` **compose** son \`Moteur\` (\`this.moteur = new Moteur(type);\` dans son constructeur : deux voitures n'ont jamais le même moteur),
est **associée** à un \`Conducteur\` (reçu en paramètre, éventuellement partagé), et le \`Garage\` **agrège** des voitures.
Chaque relation se reconnaît donc à **où** est fait le \`new\`.

> **À pratiquer →** [Garage, Voitures, Moteurs et Conducteur](exo:garage)
`,
    cheatSheetTable: {
      caption: "Héritage et associations",
      headers: ["Écriture", "Rôle"],
      rows: [
        ["class B extends A", "B hérite de A (une seule classe mère en Java)"],
        ["super(args)", "constructeur parent (1re ligne du constructeur)"],
        ["super.decrire()", "version parente d'une méthode redéfinie"],
        ["@Override", "redéfinition vérifiée"],
        ["protected", "accessible dans les sous-classes"],
        ["A a = new B();", "polymorphisme (B est un A)"],
        ["x instanceof A", "test de type"],
        ["private Auteur auteur;", "association (référence)"],
        ["private ArrayList<Eleve> eleves = new ArrayList<>();", "agrégation : on ajoute des objets existants"],
        ["pieces.add(new Piece(nom));  // dans Maison", "composition : le tout crée ses parties"],
      ],
    },
    memoryNote: md`
**Agrégation vs composition en mémoire :**

\`\`\`
Agrégation (Salle / Eleve)                 Composition (Maison / Piece)
 e1 ──► Eleve "Alice"  ◄──┐                 m ──► Maison ──► pieces ──► Piece "cuisine"
 e2 ──► Eleve "Bob"    ◄──┤                                         └─► Piece "salon"
 s ──► Salle ──► eleves ──┘                  (aucune autre référence vers les pièces)
 s = null  →  Alice et Bob existent encore   m = null  →  les pièces deviennent inaccessibles
\`\`\`

**Pièges :**
- Oublier \`super(...)\` quand la classe mère n'a pas de constructeur sans argument → erreur de compilation.
- Redéfinir avec une signature différente (\`decrire(int x)\`) : c'est une **surcharge**, pas une redéfinition — \`@Override\` le détecte.
- Composition : renvoyer la liste interne (\`return pieces;\`) permet à l'extérieur de la modifier ; renvoyer une copie.
- \`private\` n'est **pas** visible dans la sous-classe : utiliser \`protected\` ou un getter.
`,
    interactiveExampleCode: md`
import java.util.ArrayList;

class Auteur {
    private String nom;
    public Auteur(String nom) { this.nom = nom; }
    public String getNom() { return nom; }
}

class Livre {
    private String titre;
    private Auteur auteur;           // association
    public Livre(String titre, Auteur auteur) { this.titre = titre; this.auteur = auteur; }
    public String toString() { return titre + " de " + auteur.getNom(); }
}

public class Demo {
    public static void main(String[] args) {
        Auteur hugo = new Auteur("Victor Hugo");
        ArrayList<Livre> livres = new ArrayList<>();
        livres.add(new Livre("Les Misérables", hugo));
        livres.add(new Livre("Notre-Dame de Paris", hugo));
        for (Livre l : livres) {
            System.out.println(l);
        }
    }
}
`,
    quickQuiz: [
      {
        question: md`Une Maison contient des Pièces qui **ne peuvent pas exister sans elle**. Quelle relation ?`,
        options: ["Héritage", "Association simple", "Agrégation", "Composition"],
        correctIndex: 3,
        explanation: md`La durée de vie des pièces dépend de la maison : **composition** (losange plein). La maison crée elle-même ses pièces.`,
      },
      {
        question: md`Dans le constructeur de \`Voiture extends Vehicule\`, où doit se trouver \`super(marque, carburant, annee)\` ?`,
        options: ["N'importe où", "En première instruction", "En dernière instruction", "Dans main"],
        correctIndex: 1,
        explanation: md`L'objet parent doit être initialisé avant le reste : \`super(...)\` est obligatoirement la **première** instruction.`,
      },
      {
        question: md`\`Vehicule v = new Voiture(...); v.decrire();\` — quelle version de \`decrire\` s'exécute si \`Voiture\` la redéfinit ?`,
        options: ["Celle de Vehicule (type déclaré)", "Celle de Voiture (objet réel)", "Les deux", "Erreur de compilation"],
        correctIndex: 1,
        explanation: md`C'est le **polymorphisme** : la méthode choisie dépend du type **réel** de l'objet, à l'exécution.`,
      },
    ],
  },
  exercises: [
    {
      id: "vehicule-voiture",
      title: "Vehicule et Voiture (héritage)",
      difficulty: "Facile",
      isPaperModeAvailable: true,
      tags: ["héritage", "super", "@Override", "TD7"],
      descriptionMarkdown: md`
TD 7, exercice 2.

- \`Vehicule\` : marque, type de carburant, année de mise en circulation ; \`decrire()\` → \`"Peugeot 208 (hybride, 2019)"\` ; \`getMarque()\`.
- \`Voiture extends Vehicule\` : ajoute le nombre de places ; redéfinit \`decrire()\` → \`"Peugeot 208 (hybride, 2019) - 7 places"\` en réutilisant \`super.decrire()\` ;
  ajoute \`fiche()\` → \`"Voiture : Peugeot 208, 7 places"\`.
- \`main\` : l'objet Peugeot 208 hybride à 7 places (année 2019).

\`Voiture\` est la classe **publique** du fichier.
`,
      constraints: ["Ne pas dupliquer les attributs de `Vehicule` dans `Voiture`.", "Utiliser `super(...)` et `super.decrire()`."],
      hints: ["`class Vehicule { protected String marque; ... }`", "`return super.decrire() + \" - \" + places + \" places\";`"],
      starterCode: md`
class Vehicule {

}

public class Voiture extends Vehicule {

    public static void main(String[] args) {
    }
}
`,
      solutionCode: md`
class Vehicule {
    protected String marque;
    protected String carburant;
    protected int annee;

    public Vehicule(String marque, String carburant, int annee) {
        this.marque = marque;
        this.carburant = carburant;
        this.annee = annee;
    }

    public String decrire() {
        return marque + " (" + carburant + ", " + annee + ")";
    }

    public String getMarque() {
        return marque;
    }
}

public class Voiture extends Vehicule {
    private int places;

    public Voiture(String marque, String carburant, int annee, int places) {
        super(marque, carburant, annee);
        this.places = places;
    }

    @Override
    public String decrire() {
        return super.decrire() + " - " + places + " places";
    }

    public String fiche() {
        return "Voiture : " + marque + ", " + places + " places";
    }

    public static void main(String[] args) {
        Voiture v = new Voiture("Peugeot 208", "hybride", 2019, 7);
        System.out.println(v.decrire());
        System.out.println(v.fiche());
    }
}
`,
      testCases: [
        T('new Voiture("Peugeot 208", "hybride", 2019, 7).decrire()', "Peugeot 208 (hybride, 2019) - 7 places"),
        T('new Vehicule("Renault Master", "diesel", 2015).decrire()', "Renault Master (diesel, 2015)"),
        T('new Voiture("Peugeot 208", "hybride", 2019, 7).fiche()', "Voiture : Peugeot 208, 7 places"),
        H('Vehicule v = new Voiture("Clio", "essence", 2020, 5); return v.decrire();', "Clio (essence, 2020) - 5 places", "polymorphisme"),
        H('Object o = new Voiture("Clio", "essence", 2020, 5); return o instanceof Vehicule;', "true"),
        H('return new Voiture("Zoé", "électrique", 2022, 4).getMarque();', "Zoé", "méthode héritée"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`« Expliquer ce que fait le code » (TD 7). Donnez les affichages.`,
          code: md`
Vehicule a = new Vehicule("Master", "diesel", 2015);
Vehicule b = new Voiture("208", "hybride", 2019, 7);
System.out.println(a.decrire());
System.out.println(b.decrire());
System.out.println(b instanceof Voiture);
`,
          questions: [
            { question: "Ligne 3 ?", answer: "Master (diesel, 2015)" },
            { question: "Ligne 4 ?", answer: "208 (hybride, 2019) - 7 places" },
            { question: "Ligne 5 ?", answer: "true" },
          ],
          steps: [
            { explanation: "`a` est un vrai `Vehicule` : version de base de `decrire`." },
            { explanation: "`b` est déclaré `Vehicule` mais l'objet est une `Voiture` : la version **redéfinie** s'exécute (polymorphisme), qui appelle `super.decrire()` puis ajoute les places.", memory: "b ──► Voiture { marque=208, carburant=hybride, annee=2019 | places=7 }\n            └──── partie héritée ────┘" },
            { explanation: "`instanceof` teste le type réel : `true`." },
          ],
        },
      ],
    },
    {
      id: "auteur-livre",
      title: "Auteur et Livre (association simple)",
      difficulty: "Facile",
      isPaperModeAvailable: false,
      tags: ["association", "TD8"],
      descriptionMarkdown: md`
TD 8, exercice 1. Un **livre possède un auteur et un titre** ; l'auteur possède un nom.

- \`Auteur(String nom)\`, \`getNom()\` ;
- \`Livre(String titre, Auteur auteur)\`, \`getAuteur()\`, \`getTitre()\`, \`toString()\` → \`"Les Misérables, écrit par Victor Hugo"\` ;
- \`Bibliographie.livresDe(Auteur a, Livre[] livres)\` renvoie le nombre de livres du tableau écrits par **cet** auteur (même objet).

La classe publique est \`Bibliographie\` (son \`main\` crée un auteur et deux livres et les affiche).
`,
      constraints: ["Le livre garde une **référence** vers l'auteur (pas une copie du nom)."],
      hints: ["Comparer les auteurs avec `==` : on veut le **même objet** auteur."],
      starterCode: md`
class Auteur {

}

class Livre {

}

public class Bibliographie {

    public static int livresDe(Auteur a, Livre[] livres) {
        return 0;
    }

    public static void main(String[] args) {
    }
}
`,
      solutionCode: md`
class Auteur {
    private String nom;

    public Auteur(String nom) {
        this.nom = nom;
    }

    public String getNom() {
        return nom;
    }
}

class Livre {
    private String titre;
    private Auteur auteur;

    public Livre(String titre, Auteur auteur) {
        this.titre = titre;
        this.auteur = auteur;
    }

    public String getTitre() {
        return titre;
    }

    public Auteur getAuteur() {
        return auteur;
    }

    @Override
    public String toString() {
        return titre + ", écrit par " + auteur.getNom();
    }
}

public class Bibliographie {

    public static int livresDe(Auteur a, Livre[] livres) {
        int n = 0;
        for (Livre l : livres) {
            if (l.getAuteur() == a) {
                n++;
            }
        }
        return n;
    }

    public static void main(String[] args) {
        Auteur hugo = new Auteur("Victor Hugo");
        Livre l1 = new Livre("Les Misérables", hugo);
        Livre l2 = new Livre("Notre-Dame de Paris", hugo);
        System.out.println(l1);
        System.out.println(l2);
    }
}
`,
      testCases: [
        T('new Livre("Les Misérables", new Auteur("Victor Hugo"))', "Les Misérables, écrit par Victor Hugo", false, "toString()"),
        T('Auteur h = new Auteur("Victor Hugo"); Livre[] t = {new Livre("Les Misérables", h), new Livre("Notre-Dame de Paris", h), new Livre("Germinal", new Auteur("Zola"))}; return Bibliographie.livresDe(h, t);', "2"),
        H('Auteur h = new Auteur("Hugo"); Livre l = new Livre("X", h); return l.getAuteur() == h;', "true", "référence partagée"),
        H('return Bibliographie.livresDe(new Auteur("A"), new Livre[0]);', "0"),
      ],
    },
    {
      id: "salle-eleves",
      title: "Salle et Élèves (agrégation)",
      difficulty: "Moyen",
      isPaperModeAvailable: false,
      tags: ["agrégation", "ArrayList", "TD8"],
      descriptionMarkdown: md`
TD 8, exercice 2. Un **Élève** a un INE, un nom et un prénom. Une **Salle** a un nom de site et un numéro ; elle **agrège** des élèves, qui existent sans elle.

- \`Eleve(String ine, String nom, String prenom)\`, \`getIne()\`, \`toString()\` → \`"Martin Alice (INE 123A)"\` ;
- \`Salle(String site, int numero)\` avec :
  - \`ajouterEleve(Eleve e)\` : refuse (renvoie \`false\`) un élève dont l'INE est déjà présent ;
  - \`retirerEleve(String ine)\` : renvoie \`true\` si un élève a été retiré ;
  - \`nombreEleves()\` ;
  - \`listeEleves()\` : \`"Salle Ingénierie-204 : Martin Alice (INE 123A), Durand Bob (INE 456B)"\` (ordre d'ajout ; \`"Salle Ingénierie-204 : (vide)"\` si aucun élève).

\`Salle\` est la classe publique.
`,
      constraints: ["Les élèves sont créés **en dehors** de la salle puis ajoutés (agrégation)."],
      hints: ["`private ArrayList<Eleve> eleves = new ArrayList<>();`", "Pour la liste : `String.join(\", \", ...)` ou un `StringBuilder`."],
      starterCode: md`
import java.util.ArrayList;

class Eleve {

}

public class Salle {

}
`,
      solutionCode: md`
import java.util.ArrayList;

class Eleve {
    private String ine;
    private String nom;
    private String prenom;

    public Eleve(String ine, String nom, String prenom) {
        this.ine = ine;
        this.nom = nom;
        this.prenom = prenom;
    }

    public String getIne() {
        return ine;
    }

    @Override
    public String toString() {
        return nom + " " + prenom + " (INE " + ine + ")";
    }
}

public class Salle {
    private String site;
    private int numero;
    private ArrayList<Eleve> eleves = new ArrayList<>();

    public Salle(String site, int numero) {
        this.site = site;
        this.numero = numero;
    }

    public boolean ajouterEleve(Eleve e) {
        for (Eleve x : eleves) {
            if (x.getIne().equals(e.getIne())) {
                return false;
            }
        }
        eleves.add(e);
        return true;
    }

    public boolean retirerEleve(String ine) {
        for (int i = 0; i < eleves.size(); i++) {
            if (eleves.get(i).getIne().equals(ine)) {
                eleves.remove(i);
                return true;
            }
        }
        return false;
    }

    public int nombreEleves() {
        return eleves.size();
    }

    public String listeEleves() {
        StringBuilder sb = new StringBuilder("Salle " + site + "-" + numero + " : ");
        if (eleves.isEmpty()) {
            return sb.append("(vide)").toString();
        }
        for (int i = 0; i < eleves.size(); i++) {
            if (i > 0) {
                sb.append(", ");
            }
            sb.append(eleves.get(i));
        }
        return sb.toString();
    }
}
`,
      testCases: [
        T('Salle s = new Salle("Ingénierie", 204); s.ajouterEleve(new Eleve("123A", "Martin", "Alice")); s.ajouterEleve(new Eleve("456B", "Durand", "Bob")); return s.listeEleves();', "Salle Ingénierie-204 : Martin Alice (INE 123A), Durand Bob (INE 456B)"),
        T('Salle s = new Salle("Ingénierie", 204); Eleve e = new Eleve("1", "A", "B"); return s.ajouterEleve(e) + " " + s.ajouterEleve(new Eleve("1", "C", "D")) + " " + s.nombreEleves();', "true false 1", false, "INE en double refusé"),
        H('return new Salle("Bâtiment B", 12).listeEleves();', "Salle Bâtiment B-12 : (vide)"),
        H('Salle s = new Salle("S", 1); Eleve e = new Eleve("9", "Leroy", "Jeanne"); s.ajouterEleve(e); boolean r = s.retirerEleve("9"); return r + " " + s.nombreEleves() + " " + e;', "true 0 Leroy Jeanne (INE 9)", "l'élève existe encore après retrait"),
        H('return new Salle("S", 1).retirerEleve("x");', "false"),
      ],
    },
    {
      id: "maison-pieces",
      title: "Maison et Pièces (composition)",
      difficulty: "Moyen",
      isPaperModeAvailable: true,
      tags: ["composition", "TD8"],
      descriptionMarkdown: md`
TD 8, exercice 3. Une **Maison** a une adresse et contient plusieurs **Pièces** qui **ne peuvent pas exister sans elle**.

- \`Piece\` : nom et surface (\`double\`) ; \`toString()\` → \`"cuisine (12.5 m²)"\`. Son constructeur n'est **pas public** : seule la maison crée des pièces.
- \`Maison(String adresse)\` :
  - \`ajouterPiece(String nom, double surface)\` : **crée** la pièce elle-même ;
  - \`nombrePieces()\`, \`surfaceTotale()\` ;
  - \`afficherPieces()\` → \`"12 rue des Lilas : cuisine (12.5 m²), salon (25.0 m²), chambre (14.0 m²)"\` ;
  - \`getNomsPieces()\` : une **copie** (\`ArrayList<String>\`) des noms, pour que l'extérieur ne puisse pas modifier la maison.

\`Maison\` est la classe publique ; son \`main\` crée la cuisine, le salon et la chambre puis les affiche.
`,
      constraints: ["Aucune méthode ne reçoit un objet `Piece` créé à l'extérieur."],
      hints: ["`pieces.add(new Piece(nom, surface));` dans `ajouterPiece`.", "Constructeur de `Piece` sans modificateur (visibilité paquetage) ou `private` dans une classe interne."],
      starterCode: md`
import java.util.ArrayList;

class Piece {

}

public class Maison {

    public static void main(String[] args) {
    }
}
`,
      solutionCode: md`
import java.util.ArrayList;

class Piece {
    private String nom;
    private double surface;

    Piece(String nom, double surface) {
        this.nom = nom;
        this.surface = surface;
    }

    public String getNom() {
        return nom;
    }

    public double getSurface() {
        return surface;
    }

    @Override
    public String toString() {
        return nom + " (" + surface + " m²)";
    }
}

public class Maison {
    private String adresse;
    private ArrayList<Piece> pieces = new ArrayList<>();

    public Maison(String adresse) {
        this.adresse = adresse;
    }

    public void ajouterPiece(String nom, double surface) {
        pieces.add(new Piece(nom, surface));
    }

    public int nombrePieces() {
        return pieces.size();
    }

    public double surfaceTotale() {
        double total = 0;
        for (Piece p : pieces) {
            total += p.getSurface();
        }
        return total;
    }

    public String afficherPieces() {
        StringBuilder sb = new StringBuilder(adresse + " : ");
        for (int i = 0; i < pieces.size(); i++) {
            if (i > 0) {
                sb.append(", ");
            }
            sb.append(pieces.get(i));
        }
        return sb.toString();
    }

    public ArrayList<String> getNomsPieces() {
        ArrayList<String> noms = new ArrayList<>();
        for (Piece p : pieces) {
            noms.add(p.getNom());
        }
        return noms;
    }

    public static void main(String[] args) {
        Maison m = new Maison("12 rue des Lilas");
        m.ajouterPiece("cuisine", 12.5);
        m.ajouterPiece("salon", 25);
        m.ajouterPiece("chambre", 14);
        System.out.println(m.afficherPieces());
    }
}
`,
      testCases: [
        T('Maison m = new Maison("12 rue des Lilas"); m.ajouterPiece("cuisine", 12.5); m.ajouterPiece("salon", 25); m.ajouterPiece("chambre", 14); return m.afficherPieces();', "12 rue des Lilas : cuisine (12.5 m²), salon (25.0 m²), chambre (14.0 m²)"),
        T('Maison m = new Maison("x"); m.ajouterPiece("a", 10); m.ajouterPiece("b", 5.5); return m.surfaceTotale();', "15.5"),
        H('Maison m = new Maison("x"); m.ajouterPiece("a", 10); m.getNomsPieces().add("intrus"); return m.nombrePieces();', "1", "getNomsPieces renvoie une copie"),
        H('return new Maison("x").surfaceTotale();', "0.0"),
        H('Maison m = new Maison("x"); m.ajouterPiece("cuisine", 9); return m.getNomsPieces();', "[cuisine]"),
      ],
      paperTasks: [
        {
          kind: "trace",
          prompt: md`Associez chaque cas du TD 8 à sa relation : **association**, **agrégation** ou **composition**.`,
          code: md`
// (a) Un Livre possède un Auteur
// (b) Une Salle regroupe des Élèves qui existent sans elle
// (c) Une Maison contient des Pièces qui ne peuvent exister sans elle
// (d) Une Voiture a un Moteur créé avec elle
// (e) Un Garage accueille des Voitures qui peuvent être ailleurs
`,
          questions: [
            { question: "(a) ?", answer: "association" },
            { question: "(b) ?", answer: "agrégation", accepted: ["agregation"] },
            { question: "(c) ?", answer: "composition" },
            { question: "(d) ?", answer: "composition" },
            { question: "(e) ?", answer: "agrégation", accepted: ["agregation"] },
          ],
          steps: [
            { explanation: "Association simple : les deux objets vivent indépendamment, l'un **connaît** l'autre (Livre → Auteur, Voiture → Conducteur)." },
            { explanation: "Agrégation : relation tout/partie, mais les parties **survivent** au tout (Salle/Élèves, Garage/Voitures). En Java : on **ajoute** des objets créés ailleurs." },
            { explanation: "Composition : les parties **naissent et meurent** avec le tout (Maison/Pièces, Voiture/Moteur). En Java : le tout fait le `new` lui-même et n'expose pas ses parties." },
          ],
        },
      ],
    },
    {
      id: "garage",
      title: "Garage, Voitures, Moteurs et Conducteur",
      difficulty: "Type Annale",
      isPaperModeAvailable: false,
      tags: ["composition", "agrégation", "association", "TD8"],
      descriptionMarkdown: md`
TD 8, exercice 4. Modéliser un système qui gère des voitures dans un garage :

- \`Moteur\` : un type (\`"hybride"\`, \`"diesel"\`…) — **composition** : chaque voiture crée **son propre** moteur ;
- \`Conducteur\` : un nom — **association simple** ;
- \`Voiture(String modele, String typeMoteur, Conducteur conducteur)\` : crée son moteur ; \`getMoteur()\`, \`getConducteur()\` ; \`toString()\` → \`"208 [moteur hybride] conduite par Alice"\` ;
- \`Garage(String nom)\` **agrège** des voitures : \`ajouter(Voiture v)\` (refuse la même voiture deux fois → \`false\`), \`retirer(Voiture v)\`, \`nombreVoitures()\`,
  \`afficher()\` → une ligne \`"Garage du Centre (2 voitures)"\` puis une ligne \`"- ..."\` par voiture, séparées par \`\n\`.

\`Garage\` est la classe publique. Scénario du TD : un conducteur, deux voitures (chacune son moteur), un garage qui les accueille, affichage.
`,
      constraints: ["Deux voitures ne partagent jamais le même objet `Moteur`.", "Le conducteur, lui, peut être partagé."],
      hints: ["Dans le constructeur de `Voiture` : `this.moteur = new Moteur(typeMoteur);`", "`voitures.contains(v)` compare les références (pas de `equals` redéfini)."],
      starterCode: md`
import java.util.ArrayList;

class Moteur {

}

class Conducteur {

}

class Voiture {

}

public class Garage {

}
`,
      solutionCode: md`
import java.util.ArrayList;

class Moteur {
    private String type;

    Moteur(String type) {
        this.type = type;
    }

    public String getType() {
        return type;
    }
}

class Conducteur {
    private String nom;

    public Conducteur(String nom) {
        this.nom = nom;
    }

    public String getNom() {
        return nom;
    }
}

class Voiture {
    private String modele;
    private Moteur moteur;
    private Conducteur conducteur;

    public Voiture(String modele, String typeMoteur, Conducteur conducteur) {
        this.modele = modele;
        this.moteur = new Moteur(typeMoteur);
        this.conducteur = conducteur;
    }

    public Moteur getMoteur() {
        return moteur;
    }

    public Conducteur getConducteur() {
        return conducteur;
    }

    @Override
    public String toString() {
        return modele + " [moteur " + moteur.getType() + "] conduite par " + conducteur.getNom();
    }
}

public class Garage {
    private String nom;
    private ArrayList<Voiture> voitures = new ArrayList<>();

    public Garage(String nom) {
        this.nom = nom;
    }

    public boolean ajouter(Voiture v) {
        if (voitures.contains(v)) {
            return false;
        }
        voitures.add(v);
        return true;
    }

    public boolean retirer(Voiture v) {
        return voitures.remove(v);
    }

    public int nombreVoitures() {
        return voitures.size();
    }

    public String afficher() {
        StringBuilder sb = new StringBuilder(nom + " (" + voitures.size() + " voitures)");
        for (Voiture v : voitures) {
            sb.append("\n- ").append(v);
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        Conducteur alice = new Conducteur("Alice");
        Voiture v1 = new Voiture("208", "hybride", alice);
        Voiture v2 = new Voiture("Clio", "diesel", alice);
        Garage g = new Garage("Garage du Centre");
        g.ajouter(v1);
        g.ajouter(v2);
        System.out.println(g.afficher());
    }
}
`,
      testCases: [
        T('Conducteur a = new Conducteur("Alice"); Garage g = new Garage("Garage du Centre"); g.ajouter(new Voiture("208", "hybride", a)); g.ajouter(new Voiture("Clio", "diesel", a)); return g.afficher();', "Garage du Centre (2 voitures)\n- 208 [moteur hybride] conduite par Alice\n- Clio [moteur diesel] conduite par Alice", false, "scénario du TD"),
        T('Conducteur a = new Conducteur("Alice"); Voiture v1 = new Voiture("208", "hybride", a); Voiture v2 = new Voiture("208", "hybride", a); return (v1.getMoteur() != v2.getMoteur()) + " " + (v1.getConducteur() == v2.getConducteur());', "true true", false, "moteurs distincts, conducteur partagé"),
        H('Garage g = new Garage("G"); Voiture v = new Voiture("x", "diesel", new Conducteur("B")); return g.ajouter(v) + " " + g.ajouter(v) + " " + g.nombreVoitures();', "true false 1"),
        H('Garage g = new Garage("G"); Voiture v = new Voiture("x", "diesel", new Conducteur("B")); g.ajouter(v); g.retirer(v); return g.nombreVoitures() + " " + v;', "0 x [moteur diesel] conduite par B", "la voiture existe hors du garage"),
        H('return new Garage("Vide").afficher();', "Vide (0 voitures)"),
      ],
    },
  ],
};

export default mod;
