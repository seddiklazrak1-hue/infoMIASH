/** Catalogue des animations 3D (sans import de three : utilisable côté serveur et par le script de vérification). */
export const VIZ = {
  memoire: {
    title: "Références et mutabilité",
    tab: "Références",
    blurb: "Les variables sont des noms reliés à des objets. Cliquez sur un nom pour allumer tous ceux qui partagent le même objet.",
    moduleId: "py-mutabilite",
    chapter: "Python · ch. 1",
  },
  matrice: {
    title: "Double boucle for sur une matrice",
    tab: "Matrice",
    blurb: "Les deux indices i et j balaient la matrice ; chaque non-nul s'envole vers le dictionnaire.",
    moduleId: "py-matrices",
    chapter: "Python · ch. 3",
  },
  cube: {
    title: "Triple boucle et cube 3D",
    tab: "Cube 3D",
    blurb: "Trois indices c, l, k remplissent le cube de 1 à n³. Écartez les couches pour voir à l'intérieur.",
    moduleId: "java-controle-tableaux",
    chapter: "Java · ch. 3",
  },
  tri: {
    title: "Tri par sélection et tri à bulles",
    tab: "Tris",
    blurb: "Étirez les barres à la souris, puis regardez les échanges et comparez le nombre d'opérations.",
    moduleId: "py-recursivite",
    chapter: "Python · ch. 4",
  },
  fibo: {
    title: "Arbre des appels de Fibonacci",
    tab: "Fibonacci",
    blurb: "L'arbre pousse appel après appel, la pile monte et descend. Activez le mémo : l'arbre fond.",
    moduleId: "py-recursivite",
    chapter: "Python · ch. 4",
  },
  graphe: {
    title: "Parcours d'un graphe : largeur ou profondeur",
    tab: "Graphe",
    blurb: "Attrapez les sommets, choisissez le départ, et comparez la file et la pile d'appels.",
    moduleId: "py-fichiers-graphes",
    chapter: "Python · ch. 5",
  },
} as const;

export type VizId = keyof typeof VIZ;
export const isVizId = (s: string): s is VizId => Object.hasOwn(VIZ, s);
