// Analyse d'une exécution enregistrée : ce qui change à chaque étape, en français,
// et le diagnostic d'un test raté (où la mauvaise valeur a-t-elle été écrite ?).
// Code pur, sans 3D : testé par scripts/verify-content.ts.

import type { HeapObject, Language, TraceOutput, TraceStep, TraceVal } from "../types.ts";
import type { Step } from "./traces.ts";

type Heap = TraceStep["heap"];

export interface MemStep extends Step {
  t: TraceStep;
  /** Clés modifiées par cette ligne : `id.indice`, `id` (objet neuf) ou `#cadre.nom`. */
  changed: Set<string>;
  /** Cases visées par les crochets de la ligne : `l[i]`, `M[i][j]`… */
  focus: Set<string>;
  /** Accès hors limites. */
  oob: { id: string; index: number } | null;
}

export interface Diagnosis {
  tone: "bad" | "ok";
  text: string;
  /** Étape à montrer. */
  step: number | null;
}

export interface MemTrace {
  steps: MemStep[];
  diagnosis: Diagnosis | null;
  /** Cases fausses du résultat (clés `id.indice`). */
  bad: Set<string>;
}

// ---------------------------------------------------------------- Texte des valeurs
/** Un petit tuple de valeurs simples s'affiche comme une valeur : il est immuable, son partage ne change rien. */
export function inline(v: TraceVal, heap: Heap): string | null {
  if (v[0] === "v") return v[1];
  const o = heap[v[1]];
  if (o?.k !== "tuple" || o.more || o.items.length > 4 || o.items.some((x) => x[0] === "r")) return null;
  const s = `(${o.items.map((x) => x[1]).join(", ")}${o.items.length === 1 ? "," : ""})`;
  return s.length <= 18 ? s : null;
}

export function short(v: TraceVal, heap: Heap, max = 44): string {
  const go = (x: TraceVal, d: number): string => {
    if (x[0] === "v") return x[1];
    const o = heap[x[1]];
    if (!o || d > 3) return "…";
    const more = o.more ? ["…"] : [];
    if (isMap(o)) {
      if (o.k === "obj" && d > 0) return o.n;
      const body = [...o.items.map(([k, y]) => `${k}${o.k === "obj" ? "=" : ": "}${go(y, d + 1)}`), ...more].join(", ");
      return o.k === "obj" ? `${o.n}(${body})` : `{${body}}`;
    }
    const body = [...o.items.map((y) => go(y, d + 1)), ...more].join(", ");
    return o.k === "tuple" ? `(${body})` : o.k === "set" ? (body ? `{${body}}` : "set()") : `[${body}]`;
  };
  const s = go(v, 0);
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}

type MapObject = Extract<HeapObject, { k: "dict" | "obj" }>;
export const isMap = (o: HeapObject): o is MapObject => o.k === "dict" || o.k === "obj";

export function entries(o: HeapObject): [string, TraceVal][] {
  if (isMap(o)) return o.items;
  return o.items.map((v, i): [string, TraceVal] => [o.k === "set" ? v[1] : String(i), v]);
}

const sameVal = (a: TraceVal | undefined, b: TraceVal | undefined) => !!a && !!b && a[0] === b[0] && a[1] === b[1];

/** Noms qui mènent à un objet, les variables directes d'abord. */
export function namesOf(id: string, t: TraceStep): string[] {
  const direct: string[] = [];
  const via: string[] = [];
  const seen = new Set<string>();
  const todo: [string, string, number][] = [];
  for (const f of t.frames)
    for (const [n, v] of f.vars) {
      if (v[0] !== "r") continue;
      if (v[1] === id) direct.push(n);
      todo.push([v[1], n, 0]);
    }
  while (todo.length) {
    const [oid, path, d] = todo.shift()!;
    if (seen.has(oid) || d > 2) continue;
    seen.add(oid);
    const o = t.heap[oid];
    if (!o) continue;
    for (const [k, v] of entries(o)) {
      if (v[0] !== "r") continue;
      const p = o.k === "obj" ? `${path}.${k}` : `${path}[${k}]`;
      if (v[1] === id) via.push(p);
      todo.push([v[1], p, d + 1]);
    }
  }
  return [...new Set([...direct, ...via])];
}

// ---------------------------------------------------------------- Indices de la ligne de code
/** Petite arithmétique entière : + - * et parenthèses. */
function arith(src: string): number | null {
  const tok = src.match(/\d+|[-+*()]/g);
  if (!tok || tok.join("") !== src.replace(/\s/g, "")) return null;
  let p = 0;
  const atom = (): number => {
    const t = tok[p++];
    if (t === "-") return -atom();
    if (t === "(") {
      const v = sum();
      p++;
      return v;
    }
    return Number(t);
  };
  const prod = (): number => {
    let v = atom();
    while (tok[p] === "*") {
      p++;
      v *= atom();
    }
    return v;
  };
  const sum = (): number => {
    let v = prod();
    while (tok[p] === "+" || tok[p] === "-") v = tok[p++] === "+" ? v + prod() : v - prod();
    return v;
  };
  const v = sum();
  return p === tok.length && Number.isFinite(v) ? v : null;
}

const ACCESS = /([A-Za-z_]\w*)((?:\s*\[[^[\]]+\]|\.(?:get|put|set)\([^(),]+)+)/g;

function subscripts(src: string, t: TraceStep, lang: Language) {
  const focus = new Set<string>();
  let oob: MemStep["oob"] = null;
  const vars = new Map<string, TraceVal>();
  for (const f of t.frames) if (f.fn === "(global)") f.vars.forEach(([n, v]) => vars.set(n, v));
  const top = t.frames.at(-1);
  const self = top?.vars.find(([n]) => n === "this")?.[1];
  if (self?.[0] === "r") entries(t.heap[self[1]]).forEach(([n, v]) => vars.set(n, v));
  top?.vars.forEach(([n, v]) => vars.set(n, v));
  const clean = src.replace(/#.*$|\/\/.*$/, "").replace(/"[^"]*"|'[^']*'/g, (s) => (s.includes("[") ? '""' : s));

  for (const m of clean.matchAll(ACCESS)) {
    let cur = vars.get(m[1]);
    for (const part of m[2].matchAll(/\[([^[\]]+)\]|\.(?:get|put|set)\(([^(),]+)/g)) {
      if (cur?.[0] !== "r") break;
      const id: string = cur[1];
      const o: HeapObject | undefined = t.heap[id];
      const expr = (part[1] ?? part[2]).trim();
      if (!o || expr.includes(":")) break;
      const replaced = expr.replace(/[A-Za-z_]\w*/g, (n) => {
        const v = vars.get(n);
        return v?.[0] === "v" ? v[1] : "?";
      });
      let key: string | null = null;
      if (o.k === "dict") {
        const tuple = expr.match(/^\(?\s*(\w+)\s*,\s*(\w+)\s*\)?$/);
        key = tuple ? `(${tuple.slice(1).map((n) => (vars.get(n)?.[0] === "v" ? vars.get(n)![1] : n)).join(", ")})` : replaced;
      } else if (o.k === "list" || o.k === "tuple") {
        let i = arith(replaced);
        if (i === null) break;
        const size = o.items.length + o.more;
        if (i < 0 && lang === "python" && i >= -size) i += size;
        if (i < 0 || i >= size) {
          oob = { id, index: i };
          break;
        }
        key = String(i);
      }
      if (key === null) break;
      const hit = entries(o).find(([k]) => k === key);
      if (!hit) break;
      focus.add(`${id}.${key}`);
      cur = hit[1];
    }
  }
  return { focus, oob };
}

// ---------------------------------------------------------------- Étapes racontées
const KIND: Record<HeapObject["k"], string> = { list: "une nouvelle liste", tuple: "un nouveau tuple", set: "un nouvel ensemble", dict: "un nouveau dictionnaire", obj: "un nouvel objet" };

function describe(prev: TraceStep | undefined, t: TraceStep, changed: Set<string>): string[] {
  const out: string[] = [];
  const top = t.frames.length - 1;
  const before = prev?.frames[top]?.fn === t.frames[top]?.fn ? new Map(prev?.frames[top]?.vars) : new Map<string, TraceVal>();

  for (const [n, v] of t.frames[top]?.vars ?? []) {
    if (n === "this" || !changed.has(`#${top}.${n}`)) continue;
    const text = inline(v, t.heap);
    if (text !== null) {
      out.push(before.has(n) ? `${n} passe à ${text}.` : `${n} vaut ${text}.`);
    } else if (prev?.heap[v[1]]) {
      const others = namesOf(v[1], t).filter((x) => x !== n);
      out.push(others.length ? `${n} désigne le même objet que ${others[0]} : aucune copie.` : `${n} désigne maintenant ${short(v, t.heap)}.`);
    } else out.push(`${n} désigne ${KIND[t.heap[v[1]].k]} : ${short(v, t.heap)}.`);
  }

  for (const [id, o] of Object.entries(t.heap)) {
    const old = prev?.heap[id];
    if (!old || out.length > 3) continue;
    const a = new Map(entries(old));
    const b = new Map(entries(o));
    const mods = [...b].filter(([k, v]) => a.has(k) && !sameVal(a.get(k), v));
    const added = [...b].filter(([k]) => !a.has(k));
    const gone = [...a].filter(([k]) => !b.has(k));
    if (!mods.length && !added.length && !gone.length) continue;
    const names = namesOf(id, t);
    const me = names[0] ?? "l'objet";
    const at = (k: string) => (o.k === "obj" ? `${me}.${k}` : `${me}[${k}]`);
    if (o.k === "list" && old.items.length !== o.items.length) out.push(`${me} devient ${short(["r", id], t.heap)}.`);
    else if (o.k === "set") out.push(`${me} devient ${short(["r", id], t.heap)}.`);
    else {
      for (const [k, v] of mods.slice(0, 2)) out.push(`${at(k)} passe de ${short(a.get(k)!, prev!.heap, 18)} à ${short(v, t.heap, 18)}.`);
      for (const [k, v] of added.slice(0, 2)) out.push(`${at(k)} est créé avec ${short(v, t.heap, 18)}.`);
      for (const [k] of gone.slice(0, 2)) out.push(`${at(k)} est supprimé.`);
    }
    const alias = names.filter((n) => !/[.[]/.test(n) && n !== "this");
    if (alias.length > 1) out.push(`L'objet est partagé : ${alias.join(" et ")} voient tous le changement.`);
  }
  return out;
}

function changes(prev: TraceStep | undefined, t: TraceStep): Set<string> {
  const c = new Set<string>();
  t.frames.forEach((f, i) => {
    const same = prev?.frames[i]?.fn === f.fn && !(t.ev === "call" && i === t.frames.length - 1);
    const old = new Map(same ? prev!.frames[i].vars : []);
    for (const [n, v] of f.vars) if (!sameVal(old.get(n), v)) c.add(`#${i}.${n}`);
  });
  for (const [id, o] of Object.entries(t.heap)) {
    const old = prev?.heap[id];
    if (!old) {
      c.add(id);
      continue;
    }
    const a = new Map(entries(old));
    for (const [k, v] of entries(o)) if (!sameVal(a.get(k), v)) c.add(`${id}.${k}`);
  }
  return c;
}

/** Une condition est vraie si l'exécution est entrée dans le bloc (Python : ligne suivante non vide). */
function condition(code: string[], t: TraceStep, next: TraceStep | undefined, lang: Language): string | null {
  const src = code[t.line - 1] ?? "";
  const m = src.match(/^\s*(?:if|elif|while)\b\s*(.+?):\s*(#.*)?$/);
  if (lang !== "python" || !m || !next || next.fn !== t.fn || next.ev === "error") return null;
  let body = t.line;
  while (body < code.length && /^\s*(#.*)?$/.test(code[body])) body++;
  return `${m[1]} : ${next.line === body + 1 ? "vrai, on entre dans le bloc" : "faux, on saute le bloc"}.`;
}

// ---------------------------------------------------------------- Comparaison obtenu / attendu
const bare = (s: string) => s.replace(/^"([\s\S]*)"$/, "$1").replace(/^'([\s\S]*)'$/, "$1");
function sameLeaf(a: string, b: string) {
  if (a === b || bare(a) === bare(b)) return true;
  const x = Number(a);
  const y = Number(b);
  return a.trim() !== "" && b.trim() !== "" && Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(x), Math.abs(y));
}

/** Chemins (clés) des valeurs qui diffèrent, le plus à gauche d'abord. */
function diff(a: TraceVal, b: TraceVal, heap: Heap, path: string[] = []): { path: string[]; a?: TraceVal; b?: TraceVal; owner?: string }[] {
  if (a[0] === "v" && b[0] === "v") return sameLeaf(a[1], b[1]) ? [] : [{ path, a, b }];
  if (a[0] !== b[0]) return [{ path, a, b }];
  const x = heap[a[1]];
  const y = heap[b[1]];
  if (!x || !y) return [];
  if (x.k !== y.k) return [{ path, a, b }];
  const norm = (o: HeapObject) => new Map(entries(o).map(([k, v]) => [o.k === "dict" ? bare(k) : k, v] as const));
  const ea = norm(x);
  const eb = norm(y);
  const out: ReturnType<typeof diff> = [];
  for (const k of new Set([...ea.keys(), ...eb.keys()])) {
    const va = ea.get(k);
    const vb = eb.get(k);
    if (va && vb) out.push(...diff(va, vb, heap, [...path, k]).map((d) => ({ owner: a[1], ...d })));
    else out.push({ path: [...path, k], a: va, b: vb, owner: a[1] });
  }
  return out;
}

/** Java : la valeur attendue est un texte, `[[3, 1], [0, 4]]` ou `{a=1, b=2}`. On en refait des objets. */
export function parseJavaValue(text: string, heap: Heap): TraceVal {
  let p = 0;
  let n = 0;
  const value = (end: RegExp): TraceVal => {
    if (text[p] === "[" || text[p] === "{") {
      const dict = text[p] === "{";
      const close = dict ? "}" : "]";
      p++;
      const id = `attendu${n++}`;
      const items: [string, TraceVal][] = [];
      heap[id] = { k: "list", n: "", items: [], more: 0 };
      while (p < text.length && text[p] !== close) {
        let key = String(items.length);
        if (dict) {
          const eq = text.indexOf("=", p);
          if (eq < 0) break;
          key = text.slice(p, eq);
          p = eq + 1;
        }
        items.push([key, value(dict ? /[,}]/ : /[,\]]/)]);
        if (text[p] === ",") p += 2;
      }
      p++;
      heap[id] = dict ? { k: "dict", n: "dict", items, more: 0 } : { k: "list", n: "", items: items.map(([, v]) => v), more: 0 };
      return ["r", id];
    }
    const from = p;
    while (p < text.length && !end.test(text[p])) p++;
    return ["v", text.slice(from, p)];
  };
  return value(/$^/);
}

// ---------------------------------------------------------------- Assemblage
export interface TestInfo {
  expected: string;
  got: string | null;
  passed: boolean;
}

export function analyse(trace: TraceOutput, source: string, lang: Language, test?: TestInfo): MemTrace {
  const code = source.split("\n");
  const raw = trace.steps;
  const last = raw.at(-1);

  // Java : ajoute la valeur attendue à côté de la valeur obtenue.
  if (lang === "java" && test && last?.ev === "end" && last.frames[0].vars.length === 1) {
    const got = last.frames[0].vars[0][1];
    const wanted: TraceVal = got[0] === "r" && /^[[{]/.test(test.expected) ? parseJavaValue(test.expected, last.heap) : ["v", test.expected];
    last.frames[0].vars.push(["attendu", wanted]);
  }

  const steps: MemStep[] = raw.map((t, i) => {
    const prev = raw[i - 1];
    const changed = t.ev === "end" ? new Set<string>() : changes(prev, t);
    const { focus, oob } = t.line ? subscripts(code[t.line - 1] ?? "", t, lang) : { focus: new Set<string>(), oob: null };
    const top = t.frames.at(-1);
    const notes: string[] = [];
    if (t.gap) notes.push(`(${t.gap} étapes masquées.)`);
    if (t.ev === "call") {
      const args = (top?.vars ?? []).filter(([n]) => n !== "this").map(([n, v]) => `${n} = ${short(v, t.heap, 24)}`);
      notes.push(t.fn === "(programme)" ? "Le programme démarre." : `Appel de ${t.fn}(${args.join(", ")}).`);
      for (const [n, v] of top?.vars ?? []) {
        if (v[0] !== "r" || n === "this" || inline(v, t.heap) !== null) continue;
        const other = t.frames.slice(0, -1).flatMap((f) => f.vars).find(([m, w]) => m !== "this" && sameVal(v, w));
        if (other) notes.push(`${n} et ${other[0]} désignent le même objet.`);
      }
    } else if (t.ev === "error") notes.push(t.msg ?? "Erreur.");
    else if (t.ev === "end") notes.push(test && !test.passed ? "Le résultat obtenu n'est pas le résultat attendu." : "Fin de l'exécution.");
    else {
      notes.push(...describe(prev, t, changed));
      if (t.ev === "return" && t.fn !== "(programme)") {
        const none = !t.ret || t.ret[1] === "None" || (t.fn.startsWith("new ") && t.ret[1] === "null");
        notes.push(t.fn.startsWith("new ") ? "L'objet est construit." : none ? `${t.fn} se termine sans rien renvoyer.` : `${t.fn} renvoie ${short(t.ret!, t.heap)}.`);
      }
      const cond = t.ev === "line" ? condition(code, t, raw[i + 1], lang) : null;
      if (cond) notes.push(cond);
    }
    const out = t.out && t.out !== prev?.out ? t.out.trimEnd().split("\n").at(-1) : "";
    if (out) notes.push(`Affiche : ${out}`);
    return {
      t, changed, focus, oob, line: t.line,
      note: notes.join(" ") || "Cette ligne ne change rien en mémoire.",
      vars: (top?.vars ?? []).map(([n, v]) => [n, short(v, t.heap, 60)] as [string, string]),
    };
  });

  const bad = new Set<string>();
  return { steps, bad, diagnosis: diagnose(steps, trace, code, test, bad) };
}

function diagnose(steps: MemStep[], trace: TraceOutput, code: string[], test: TestInfo | undefined, bad: Set<string>): Diagnosis | null {
  if (!steps.length) return null;
  const end = steps.length - 1;

  const deep = /^(RecursionError|StackOverflowError)/.test(trace.error?.split("\n").at(-1) ?? "");
  if (deep) {
    const c = steps.findLast((s) => s.t.ev === "call");
    return { tone: "bad", step: Math.min(steps.findIndex((s) => s.t.ev === "call") + 6, end), text: `${c?.t.fn ?? "La fonction"} s'appelle sans fin : le cas d'arrêt n'est jamais atteint. Suivez la valeur des paramètres d'un appel à l'autre.` };
  }
  if (trace.stopped) {
    const tail = steps.slice(-120);
    const depth = tail.at(-1)!.t.frames.length;
    const calls = tail.filter((s) => s.t.ev === "call");
    if (calls.length > 10 && !tail.some((s) => s.t.ev === "return") && depth >= 4)
      return { tone: "bad", step: end, text: `${calls[0].t.fn} s'appelle sans fin : le cas d'arrêt n'est jamais atteint. Suivez la valeur des paramètres d'un appel à l'autre.` };
    const visits = new Map<number, MemStep[]>();
    for (const s of tail) if (/^\s*(\}\s*)?(while|for)\b/.test(code[s.line - 1] ?? "")) visits.set(s.line, [...(visits.get(s.line) ?? []), s]);
    const loop = [...visits].sort((a, b) => b[1].length - a[1].length)[0];
    if (!loop) return { tone: "bad", step: end, text: "Le programme ne s'arrête pas." };
    const src = code[loop[0] - 1];
    const names = [...new Set((src.match(/\b[A-Za-z_]\w*\b/g) ?? []).filter((n) => loop[1][0].t.frames.at(-1)?.vars.some(([m]) => m === n)))];
    const at = (s: MemStep, n: string) => s.vars.find(([m]) => m === n)?.[1];
    const frozen = names.filter((n) => new Set(loop[1].map((s) => at(s, n))).size === 1);
    const tell = names.length && frozen.length === names.length ? `${names.join(" et ")} ne change${names.length > 1 ? "nt" : ""} jamais` : `la condition reste toujours vraie`;
    return { tone: "bad", step: Math.max(0, end - tail.length + 1 + tail.indexOf(loop[1][0])), text: `Boucle infinie à la ligne ${loop[0]} : ${tell}, donc la boucle ne s'arrête pas.` };
  }

  const err = trace.error ? steps.findLastIndex((s) => s.t.ev === "error") : -1;
  if (err >= 0) {
    const s = steps[err];
    const o = s.oob && s.t.heap[s.oob.id];
    const size = o ? o.items.length + o.more : 0;
    const why = s.oob ? ` L'indice demandé est ${s.oob.index}, mais ${namesOf(s.oob.id, s.t)[0] ?? "la liste"} ${size ? `n'a que ${size} case${size > 1 ? "s" : ""} (0 à ${size - 1})` : "est vide"}.` : "";
    return { tone: "bad", step: err, text: `Le programme s'arrête à la ligne ${s.line} : ${s.t.msg}.${why}` };
  }
  if (trace.error) return { tone: "bad", step: end, text: trace.error.split("\n").at(-1)! };
  if (!test) return null;
  if (test.passed) return { tone: "ok", step: null, text: "Ce test réussit : voici comment votre programme arrive au résultat." };

  const fin = steps[end].t;
  const got = fin.frames[0]?.vars.find(([n]) => n === "obtenu")?.[1];
  const want = fin.frames[0]?.vars.find(([n]) => n === "attendu")?.[1];
  const ret = steps.findLastIndex((s) => s.t.ev === "return");
  if (fin.ev !== "end" || !got || !want) return { tone: "bad", step: ret < 0 ? end : ret, text: `Obtenu : ${test.got ?? "rien"}. Attendu : ${test.expected}.` };
  if (got[1] === "None") return { tone: "bad", step: ret, text: "Votre fonction renvoie None : il manque sans doute un return, ou il n'est pas atteint." };

  const ds = diff(got, want, fin.heap);
  for (const d of ds) if (d.owner) bad.add(`${d.owner}.${entries(fin.heap[d.owner]).find(([k]) => k === d.path.at(-1) || bare(k) === d.path.at(-1))?.[0] ?? d.path.at(-1)}`);
  const d = ds[0];
  const val = (v?: TraceVal) => (v ? short(v, fin.heap, 30) : "");
  if (!d || !d.path.length) {
    // Deux textes : on montre le premier caractère qui diffère.
    const g = test.got ?? "";
    const e = test.expected;
    let i = 0;
    while (i < g.length && g[i] === e[i]) i++;
    const where = g.length > 12 && i > 0 && i < g.length ? ` Première différence après « ${g.slice(Math.max(0, i - 14), i).replace(/\n/g, "↵")} ».` : "";
    const line = ret >= 0 ? ` Cette valeur est renvoyée à la ligne ${steps[ret].line}.` : "";
    return { tone: "bad", step: ret >= 0 ? ret : end, text: `Obtenu ${val(got)}, attendu ${val(want)}.${where}${line}` };
  }
  const where = `résultat${d.path.map((k) => `[${k}]`).join("")}`;
  const what = !d.a ? `${where} manque (attendu : ${val(d.b)}).` : !d.b ? `${where} = ${val(d.a)} est en trop.` : `${where} vaut ${val(d.a)} au lieu de ${val(d.b)}.`;
  // Dernière étape qui a écrit cette case, sinon celle qui a créé l'objet.
  const key = d.owner && `${d.owner}.${d.path.at(-1)}`;
  const writes = (s: MemStep) => /(^|[^=!<>])=(?!=)|\.(put|set|add|append)\(/.test(code[s.line - 1] ?? "") && !/^\s*(\}\s*)?(for|while|if|elif|else)\b/.test(code[s.line - 1] ?? "");
  let w = d.a ? steps.findLastIndex((s) => s.t.ev !== "end" && [...s.changed, ...(writes(s) ? s.focus : [])].some((c) => c === key || (c.startsWith(`${d.owner}.`) && bare(c.slice(d.owner!.length + 1)) === d.path.at(-1)))) : -1;
  let verb = "Cette valeur est écrite";
  if (w < 0 && d.a) {
    w = steps.findIndex((s) => s.changed.has(d.owner!));
    verb = "Cette valeur est là depuis la création de l'objet,";
  }
  const twins = d.owner ? namesOf(d.owner, { ...fin, frames: [{ fn: "", vars: [["résultat", got]] }] }) : [];
  const shared = twins.length > 1 ? ` Attention : ${twins.slice(0, 2).join(" et ")} sont un seul et même objet.` : "";
  if (w < 0) return { tone: "bad", step: ret >= 0 ? ret : end, text: what + shared };
  return { tone: "bad", step: w, text: `${what} ${verb} à la ligne ${steps[w].line}.${shared}` };
}
