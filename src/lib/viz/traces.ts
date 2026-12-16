/** Traces d'exécution précalculées : chaque étape = une ligne de code + l'état des variables. Aucune dépendance 3D. */
export interface Step {
  /** Ligne surlignée (1 = première). */
  line: number;
  vars: [string, string][];
  note: string;
}

const list = (a: (string | number)[]) => `[${a.join(", ")}]`;

// ---------------------------------------------------------------- Matrice
export const MATRICE_CODE = [
  "def dense_vers_creux(M):",
  "    n, m = len(M), len(M[0])",
  "    d = {}",
  "    for i in range(n):",
  "        for j in range(m):",
  "            if M[i][j] != 0:",
  "                d[(i, j)] = M[i][j]",
  "    return (n, m, d)",
];
export interface MatriceStep extends Step {
  i: number | null;
  j: number | null;
  /** Nombre de paires déjà rangées dans d. */
  stored: number;
}
export function traceMatrice(M: number[][]): MatriceStep[] {
  const n = M.length;
  const m = M[0].length;
  const out: MatriceStep[] = [];
  let stored = 0;
  let tests = 0;
  const push = (line: number, i: number | null, j: number | null, note: string) =>
    out.push({
      line, i, j, stored, note,
      vars: [["i", i === null ? "–" : String(i)], ["j", j === null ? "–" : String(j)], ["len(d)", String(stored)], ["tests", `${tests} / ${n * m}`]],
    });
  push(3, null, null, "Le dictionnaire d est vide. On va regarder toutes les cases, une par une.");
  for (let i = 0; i < n; i++) {
    push(4, i, null, `La boucle externe choisit la ligne i = ${i}. j va repartir de 0.`);
    for (let j = 0; j < m; j++) {
      tests++;
      const v = M[i][j];
      push(6, i, j, v ? `M[${i}][${j}] = ${v} : différent de 0, on le garde.` : `M[${i}][${j}] = 0 : rien à stocker, j avance.`);
      if (v) {
        stored++;
        push(7, i, j, `On range la paire (${i}, ${j}) : ${v} dans d.`);
      }
    }
  }
  push(8, null, null, `${n} × ${m} = ${n * m} cases testées, ${stored} valeur(s) stockée(s).`);
  return out;
}

// ---------------------------------------------------------------- Cube
export const CUBE_CODE = [
  "int[][][] cube = new int[n][n][n];",
  "int valeur = 1;",
  "for (int c = 0; c < n; c++)",
  "    for (int l = 0; l < n; l++)",
  "        for (int k = 0; k < n; k++) {",
  "            cube[c][l][k] = valeur;",
  "            valeur++;",
  "        }",
];
export interface CubeStep extends Step {
  filled: number;
}
export function traceCube(n: number): CubeStep[] {
  const out: CubeStep[] = [
    { line: 1, filled: 0, vars: [["c", "–"], ["l", "–"], ["k", "–"], ["valeur", "1"]], note: `${n}³ = ${n ** 3} cases, toutes à 0.` },
  ];
  let valeur = 1;
  for (let c = 0; c < n; c++)
    for (let l = 0; l < n; l++)
      for (let k = 0; k < n; k++) {
        const why =
          k > 0 ? "k avance d'une colonne." : l > 0 ? "k a fini : l passe à la ligne suivante, k repart de 0." : c > 0 ? "l et k ont fini : c passe à la couche suivante." : "Première case.";
        out.push({
          line: 6,
          filled: valeur,
          vars: [["c", String(c)], ["l", String(l)], ["k", String(k)], ["valeur", String(valeur)]],
          note: `cube[${c}][${l}][${k}] = ${valeur}. ${why}`,
        });
        valeur++;
      }
  out.push({ line: 8, filled: n ** 3, vars: [["c", "–"], ["l", "–"], ["k", "–"], ["valeur", String(valeur)]], note: `Terminé : ${n ** 3} affectations, soit n³.` });
  return out;
}

// ---------------------------------------------------------------- Tris
export type Algo = "selection" | "bulles";
export const TRI_CODE: Record<Algo, string[]> = {
  selection: [
    "def tri_par_selection(l):",
    "    n = len(l)",
    "    for i in range(n - 1):",
    "        indice_min = i",
    "        for j in range(i + 1, n):",
    "            if l[j] < l[indice_min]:",
    "                indice_min = j",
    "        l[i], l[indice_min] = l[indice_min], l[i]",
    "    return l",
  ],
  bulles: [
    "def tri(l):",
    "    n = len(l)",
    "    for p in range(n - 1):",
    "        echange = False",
    "        for i in range(n - 1 - p):",
    "            if l[i] > l[i+1]:",
    "                l[i], l[i+1] = l[i+1], l[i]",
    "                echange = True",
    "        if not echange:",
    "            break",
    "    return l",
  ],
};
export interface TriStep extends Step {
  /** order[position] = identifiant de la barre (indice de départ). */
  order: number[];
  compare: number[];
  min: number | null;
  sorted: number[];
  swap: boolean;
}
export function traceTri(values: number[], algo: Algo): TriStep[] {
  const n = values.length;
  const order = values.map((_, i) => i);
  const v = (p: number) => values[order[p]];
  const out: TriStep[] = [];
  const sorted: number[] = [];
  let comps = 0;
  let swaps = 0;
  const push = (line: number, idx: [string, string][], note: string, o: Partial<TriStep> = {}) =>
    out.push({
      line, note, order: [...order], sorted: [...sorted], compare: [], min: null, swap: false, ...o,
      vars: [...idx, ["comparaisons", String(comps)], ["échanges", String(swaps)]],
    });
  const none = (): [string, string][] => (algo === "selection" ? [["i", "–"], ["j", "–"], ["indice_min", "–"]] : [["p", "–"], ["i", "–"], ["echange", "–"]]);
  push(2, none(), `n = ${n}. Étirez une barre pour changer sa valeur.`);

  if (algo === "selection") {
    for (let i = 0; i < n - 1; i++) {
      let min = i;
      const idx = (j: string): [string, string][] => [["i", String(i)], ["j", j], ["indice_min", String(min)]];
      push(4, idx("–"), `On cherche le minimum de l[${i}:]. Candidat : l[${i}] = ${v(i)}.`, { min });
      for (let j = i + 1; j < n; j++) {
        comps++;
        const less = v(j) < v(min);
        push(6, idx(String(j)), `${v(j)} < ${v(min)} ? ${less ? "Oui." : "Non, on continue."}`, { min, compare: [j, min] });
        if (less) {
          min = j;
          push(7, idx(String(j)), `Nouveau minimum : ${v(min)}, à l'indice ${min}.`, { min });
        }
      }
      const same = min === i;
      if (!same) swaps++;
      [order[i], order[min]] = [order[min], order[i]];
      sorted.push(i);
      push(8, idx("–"), same ? `${v(i)} est déjà à sa place.` : `${v(i)} prend sa place définitive, à l'indice ${i}.`, { swap: !same, compare: same ? [] : [i, min] });
    }
    sorted.push(n - 1);
  } else {
    for (let p = 0; p < n - 1; p++) {
      let ech = false;
      const idx = (i: string): [string, string][] => [["p", String(p)], ["i", i], ["echange", ech ? "True" : "False"]];
      push(4, idx("–"), `Passage p = ${p} : le plus grand restant va remonter vers la droite.`);
      for (let i = 0; i < n - 1 - p; i++) {
        comps++;
        const bad = v(i) > v(i + 1);
        push(6, idx(String(i)), `${v(i)} > ${v(i + 1)} ? ${bad ? "Oui, il faut échanger." : "Non, ils sont dans l'ordre."}`, { compare: [i, i + 1] });
        if (bad) {
          swaps++;
          ech = true;
          [order[i], order[i + 1]] = [order[i + 1], order[i]];
          push(7, idx(String(i)), "Échange des deux voisins.", { compare: [i, i + 1], swap: true });
        }
      }
      sorted.push(n - 1 - p);
      if (!ech) {
        push(10, idx("–"), "Aucun échange pendant ce passage : la liste est triée, on s'arrête.");
        break;
      }
    }
  }
  sorted.splice(0, sorted.length, ...order.map((_, i) => i));
  push(algo === "selection" ? 9 : 11, none(), `Trié : ${comps} comparaisons et ${swaps} échange(s) pour n = ${n}.`);
  return out;
}

// ---------------------------------------------------------------- Fibonacci
export const FIBO_CODE = {
  naif: ["def fibo(n):", "    if n <= 1:", "        return n", "    return fibo(n - 1) + fibo(n - 2)"],
  memo: ["memo = {0: 0, 1: 1}", "def fibo_memo(n):", "    if n not in memo:", "        memo[n] = fibo_memo(n-1) + fibo_memo(n-2)", "    return memo[n]"],
};
export interface Call {
  id: number;
  n: number;
  parent: number | null;
  depth: number;
  x: number;
  value: number;
}
export interface FiboStep extends Step {
  /** Appels déjà lancés / terminés (identifiants croissants dans l'ordre d'appel). */
  started: number;
  done: number[];
  stack: number[];
  current: number | null;
}
export function traceFibo(n0: number, memoize: boolean): { calls: Call[]; steps: FiboStep[]; width: number; depth: number } {
  const calls: Call[] = [];
  const steps: FiboStep[] = [];
  const done: number[] = [];
  const stack: number[] = [];
  const memo = new Map([[0, 0], [1, 1]]);
  const name = memoize ? "fibo_memo" : "fibo";
  let leaf = 0;
  let depthMax = 0;
  const push = (line: number, current: number | null, note: string) =>
    steps.push({
      line, current, note, started: calls.length, done: [...done], stack: [...stack],
      vars: [
        ["n", current === null ? "–" : String(calls[current].n)],
        ["appels", String(calls.length)],
        ["pile", String(stack.length)],
        ...(memoize ? ([["memo", `{${[...memo].map(([k, v]) => `${k}: ${v}`).join(", ")}}`]] as [string, string][]) : []),
      ],
    });
  function visit(n: number, parent: number | null, depth: number): Call {
    const c: Call = { id: calls.length, n, parent, depth, x: 0, value: 0 };
    calls.push(c);
    stack.push(c.id);
    depthMax = Math.max(depthMax, depth);
    const direct = memoize ? memo.has(n) : n <= 1;
    push(memoize ? 3 : 2, c.id, `Appel ${name}(${n})${direct ? (memoize ? " : déjà dans memo." : " : cas de base.") : ". Il faut d'abord calculer les deux appels suivants."}`);
    if (direct) {
      c.x = leaf++;
      c.value = memoize ? memo.get(n)! : n;
    } else {
      const a = visit(n - 1, c.id, depth + 1);
      const b = visit(n - 2, c.id, depth + 1);
      c.x = (a.x + b.x) / 2;
      c.value = a.value + b.value;
      if (memoize) memo.set(n, c.value);
    }
    done.push(c.id);
    stack.pop();
    push(memoize ? 5 : direct ? 3 : 4, c.id, `${name}(${n}) renvoie ${c.value} et quitte la pile.`);
    return c;
  }
  push(1, null, `On va calculer ${name}(${n0}). Cliquez sur un appel pour repérer ses doublons.`);
  const root = visit(n0, null, 0);
  push(memoize ? 5 : 4, null, `${name}(${n0}) = ${root.value}, en ${calls.length} appels.`);
  return { calls, steps, width: leaf - 1, depth: depthMax };
}

// ---------------------------------------------------------------- Graphe
export type Parcours = "largeur" | "profondeur";
export const GRAPHE_CODE: Record<Parcours, string[]> = {
  largeur: [
    "def parcours_largeur(graphe, depart):",
    "    vus, file, ordre = {depart}, [depart], []",
    "    while file:",
    "        s = file.pop(0)",
    "        ordre.append(s)",
    "        for v in sorted(graphe[s]):",
    "            if v not in vus:",
    "                vus.add(v)",
    "                file.append(v)",
    "    return ordre",
  ],
  profondeur: [
    "def visiter(s):",
    "    vus.add(s)",
    "    ordre.append(s)",
    "    for v in sorted(graphe[s]):",
    "        if v not in vus:",
    "            visiter(v)",
    "",
    "visiter(depart)",
  ],
};
export interface GrapheStep extends Step {
  current: number | null;
  edge: [number, number] | null;
  vus: number[];
  ordre: number[];
  /** File (largeur) ou pile d'appels (profondeur). */
  attente: number[];
  /** Arêtes qui ont servi à découvrir un sommet. */
  tree: [number, number][];
}
export function traceGraphe(aretes: [number, number][], depart: number, mode: Parcours): GrapheStep[] {
  const g = new Map<number, number[]>();
  for (const [a, b] of aretes) {
    g.set(a, [...(g.get(a) ?? []), b]);
    g.set(b, [...(g.get(b) ?? []), a]);
  }
  g.forEach((l) => l.sort((a, b) => a - b));
  const vus: number[] = [];
  const ordre: number[] = [];
  const attente: number[] = [];
  const tree: [number, number][] = [];
  const out: GrapheStep[] = [];
  const push = (line: number, current: number | null, v: number | null, note: string) =>
    out.push({
      line, current, note, edge: current !== null && v !== null ? [current, v] : null,
      vus: [...vus], ordre: [...ordre], attente: [...attente], tree: [...tree],
      vars: [["s", current === null ? "–" : String(current)], ["v", v === null ? "–" : String(v)], [mode === "largeur" ? "file" : "pile d'appels", list(attente)], ["ordre", list(ordre)]],
    });

  if (mode === "largeur") {
    vus.push(depart);
    attente.push(depart);
    push(2, null, null, `Le départ ${depart} est marqué vu et entre dans la file.`);
    while (attente.length) {
      const s = attente.shift()!;
      ordre.push(s);
      push(4, s, null, `On retire ${s}, le premier de la file.`);
      for (const v of g.get(s)!) {
        if (vus.includes(v)) push(7, s, v, `${v} est déjà vu : on l'ignore.`);
        else {
          vus.push(v);
          attente.push(v);
          tree.push([s, v]);
          push(9, s, v, `${v} est nouveau : il entre à la fin de la file.`);
        }
      }
    }
    push(10, null, null, `File vide. Ordre : ${list(ordre)}.`);
  } else {
    push(8, null, null, `On lance visiter(${depart}).`);
    const visiter = (s: number) => {
      vus.push(s);
      ordre.push(s);
      attente.push(s);
      push(3, s, null, `visiter(${s}) : un appel de plus sur la pile.`);
      for (const v of g.get(s)!) {
        if (vus.includes(v)) push(5, s, v, `${v} est déjà vu : on l'ignore.`);
        else {
          tree.push([s, v]);
          push(6, s, v, `${v} est nouveau : on descend tout de suite vers lui.`);
          visiter(v);
        }
      }
      attente.pop();
      push(4, attente.at(-1) ?? null, null, attente.length ? `visiter(${s}) est fini : on remonte à ${attente.at(-1)}.` : `visiter(${s}) est fini.`);
    };
    visiter(depart);
    push(8, null, null, `Pile vide. Ordre : ${list(ordre)}.`);
  }
  return out;
}
