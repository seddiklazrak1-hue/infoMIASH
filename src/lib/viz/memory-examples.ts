// Exemples de la scène « Références et mutabilité ».
// Leurs exécutions sont enregistrées dans memory-traces.json par `npm run build:traces`
// (vraie exécution Python, jouée sans télécharger Pyodide). verify:content contrôle qu'elles sont à jour.

export const MEMORY_EXAMPLES = [
  {
    id: "alias",
    label: "Deux noms",
    code: `l = [1, 2, 3]
m = l
m.append(4)
c = l.copy()
c.append(5)`,
  },
  {
    id: "fonction",
    label: "Muter ou réaffecter",
    code: `def f(x):
    x[1] = 3

def g(x):
    x = [0, 0]

l = [1, 2, 3]
f(l)
g(l)`,
  },
  {
    id: "new-inplace",
    label: "new / inplace",
    code: `def double_new(d):
    res = {}
    for cle, val in d.items():
        res[cle] = val * 2
    return res

def double_inplace(d):
    for cle in d:
        d[cle] = d[cle] * 2

notes = {"a": 1, "b": 5}
copie = double_new(notes)
double_inplace(notes)`,
  },
  {
    id: "matrice",
    label: "Piège [[0]*m]*n",
    code: `piege = [[0] * 3] * 2
piege[0][1] = 7

ok = [[0] * 3 for _ in range(2)]
ok[0][1] = 7`,
  },
] as const;
